import { computed, onMounted, onUnmounted, ref } from "vue";
import { CLOCK_URLS, attendanceApiService } from "../pages/self-service/services/attendance.api.service.js";
import { applyPendingClockEvents } from "../utils/attendanceOfflineOverlay.js";
import { capturePosition } from "../services/offline/geolocation.js";
import { currentUser, isOfflineEligible } from "../services/offline/offlineCache.js";
import { isUnlockedFor } from "../services/offline/offlineCrypto.js";
import { enqueueAction, listActions, newEventId } from "../services/offline/offlineQueue.js";
import { parseApiError } from "../utils/apiErrors.js";
import { minutesSinceCheckIn } from "../utils/attendanceDuration.js";
import { formatHoursLabel } from "../data/dashboardEmployeeDemo.js";
import { useI18n } from "../i18n/index.js";

function toIsoDate(value) {
  if (!value) return "";
  if (value instanceof Date) {
    const y = value.getFullYear();
    const m = String(value.getMonth() + 1).padStart(2, "0");
    const d = String(value.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
  const iso = String(value).match(/\d{4}-\d{2}-\d{2}/);
  return iso ? iso[0] : "";
}

function formatClock(value, locale) {
  if (!value) return null;
  const match = String(value).trim().match(/^(\d{1,2}):(\d{2})/);
  if (!match) return String(value);
  const hours = Number(match[1]);
  const minutes = match[2];
  if (locale === "en") {
    const suffix = hours >= 12 ? "PM" : "AM";
    return `${hours % 12 || 12}:${minutes} ${suffix}`;
  }
  return `${String(hours).padStart(2, "0")}:${minutes}`;
}

const EMPTY = {
  todayIso: toIsoDate(new Date()),
  phase: "out",
  checkIn: null,
  checkOut: null,
  checkInRaw: null,
  workingHours: "0m",
  breakMinutes: 0,
  breakStartedAt: null,
  isOnBreak: false,
  serverNow: null,
  pendingSync: false,
};

/** Pointages faits hors connexion, pas encore envoyés. */
async function pendingClockEvents() {
  const user = currentUser();
  if (!isOfflineEligible(user) || !isUnlockedFor(user.id)) return [];
  const actions = await listActions(user.id, { kind: "attendance" });
  return actions
    .filter((a) => a.status === "pending")
    .map((a) => ({ type: a.body?.type, capturedAt: a.body?.captured_at }));
}

function mapPayload(payload) {
  const today = payload?.today || {};
  const record = today.record || null;
  const checkIn = record?.check_in ?? record?.checkIn ?? null;
  const checkOut = record?.check_out ?? record?.checkOut ?? null;
  const checkInRaw = record?.check_in_at ?? checkIn;
  const breakStartedAt = record?.active_break_started_at ?? null;
  const isOnBreak = Boolean(record?.is_on_break);
  const dateIso =
    toIsoDate(record?.date ?? today.date) || toIsoDate(new Date());
  const workingMinutes = Number(
    record?.working_minutes ?? record?.workingMinutes ?? 0
  );

  let phase = "out";
  if (checkIn && !checkOut) phase = isOnBreak ? "break" : "in";
  else if (checkIn && checkOut) phase = "done";

  return {
    todayIso: dateIso,
    phase,
    checkIn: checkIn,
    checkOut: checkOut,
    checkInRaw,
    workingHours: formatHoursLabel(workingMinutes),
    breakMinutes: Math.max(
      0,
      Number(record?.recorded_break_minutes ?? record?.break_minutes ?? 0) || 0,
    ),
    breakStartedAt,
    isOnBreak,
    serverNow: payload?.server_now ?? null,
  };
}

/** Pointage flottant (FAB + modal présence). */
export function useEmployeeWorkTimer() {
  const { t, locale } = useI18n();
  const open = ref(false);
  const loading = ref(true);
  const acting = ref(false);
  const error = ref("");
  /** Information non bloquante (pointage gardé sur le téléphone, etc.). */
  const notice = ref("");
  const state = ref({ ...EMPTY });
  const tick = ref(0);
  const serverTimeAtSync = ref(null);
  let tickTimer = null;
  let monotonicTimeAtSync = 0;

  function currentServerTime() {
    if (serverTimeAtSync.value !== null && typeof performance !== "undefined") {
      return serverTimeAtSync.value + (performance.now() - monotonicTimeAtSync);
    }
    return Date.now();
  }

  const summary = computed(() => {
    void tick.value;
    void locale.value;
    const s = state.value;
    const workingHours =
      (s.phase === "in" || s.phase === "break") && s.checkInRaw
        ? formatHoursLabel(minutesSinceCheckIn(s.checkInRaw, s.todayIso, currentServerTime()))
        : s.workingHours;
    const activeBreakTimestamp = s.isOnBreak && s.breakStartedAt
      ? Date.parse(s.breakStartedAt)
      : Number.NaN;
    const activeBreakMinutes = Number.isFinite(activeBreakTimestamp)
      ? Math.max(0, Math.floor((currentServerTime() - activeBreakTimestamp) / 60000))
      : 0;
    return {
      checkIn: formatClock(s.checkIn, locale.value) || "—",
      checkOut: formatClock(s.checkOut, locale.value) || "—",
      workingHours: workingHours || "0m",
      breakDuration: formatHoursLabel(s.breakMinutes + activeBreakMinutes),
    };
  });

  const durationLabel = computed(() => {
    void tick.value;
    void locale.value;
    const s = state.value;
    if ((s.phase === "in" || s.phase === "break") && s.checkInRaw) {
      if (s.phase === "break") return summary.value.breakDuration;
      return formatHoursLabel(minutesSinceCheckIn(s.checkInRaw, s.todayIso, currentServerTime()));
    }
    if (s.phase === "done") return s.workingHours || "0m";
    return t("ss.attendance.modal.fabCheckIn");
  });

  const modalTitle = computed(() => {
    void locale.value;
    if (state.value.phase === "in") return t("ss.attendance.modal.titleIn");
    if (state.value.phase === "break") return t("ss.attendance.modal.titleBreak");
    if (state.value.phase === "done") return t("ss.attendance.modal.titleOut");
    return t("ss.attendance.modal.titleReady");
  });

  const todayIso = computed(() => state.value.todayIso);
  const phase = computed(() => state.value.phase);

  function applyPayload(payload) {
    state.value = mapPayload(payload);
    const serverTimestamp = Date.parse(state.value.serverNow || "");
    if (Number.isFinite(serverTimestamp) && typeof performance !== "undefined") {
      serverTimeAtSync.value = serverTimestamp;
      monotonicTimeAtSync = performance.now();
    }
  }

  async function load() {
    loading.value = true;
    error.value = "";
    let failed = null;
    try {
      applyPayload(await attendanceApiService.fetchMine());
    } catch (e) {
      failed = e;
      state.value = { ...EMPTY };
    }
    const pending = await pendingClockEvents().catch(() => []);
    if (pending.length) state.value = applyPendingClockEvents(state.value, pending);
    if (failed && !pending.length) {
      error.value = parseApiError(failed) || t("ss.attendance.modal.loadError");
    }
    loading.value = false;
  }

  /**
   * Pointage : heure du clic et position GPS envoyées au serveur. Sans réseau,
   * le pointage est gardé (chiffré) sur le téléphone et envoyé plus tard.
   */
  async function clock(type, errorKey) {
    acting.value = true;
    error.value = "";
    notice.value = "";
    const capturedAt = new Date().toISOString();
    const position = await capturePosition();
    const body = { client_event_id: newEventId(), captured_at: capturedAt, ...position };
    try {
      applyPayload(await attendanceApiService.clock(type, { ...body, device_now: new Date().toISOString() }));
      return true;
    } catch (e) {
      const user = currentUser();
      const canQueue = !e?.response && isOfflineEligible(user) && isUnlockedFor(user.id);
      if (canQueue) {
        const id = await enqueueAction(user.id, {
          id: body.client_event_id,
          kind: "attendance",
          url: CLOCK_URLS[type],
          body: { ...body, type, offline: true },
          label: t(`ss.attendance.offline.label.${type}`),
        });
        if (id) {
          state.value = applyPendingClockEvents(state.value, [{ type, capturedAt }]);
          notice.value = t("ss.attendance.offline.queued");
          return true;
        }
      }
      error.value = parseApiError(e) || t(errorKey);
      return false;
    } finally {
      acting.value = false;
    }
  }

  async function checkIn() {
    await clock("check_in", "ss.attendance.modal.checkInError");
  }

  async function checkOut() {
    if (await clock("check_out", "ss.attendance.modal.checkOutError")) {
      if (!notice.value) open.value = false;
    }
  }

  async function startBreak() {
    await clock("break_start", "ss.attendance.modal.startBreakError");
  }

  async function endBreak() {
    await clock("break_end", "ss.attendance.modal.endBreakError");
  }

  // Pointages hors-ligne envoyés : on recharge l'état réel du serveur.
  const onSynced = () => load();

  onMounted(() => {
    window.addEventListener("bravo:offline-synced", onSynced);
    load();
    tickTimer = window.setInterval(() => {
      tick.value += 1;
    }, 1000);
  });

  onUnmounted(() => {
    if (tickTimer) window.clearInterval(tickTimer);
    window.removeEventListener("bravo:offline-synced", onSynced);
  });

  return {
    open,
    loading,
    acting,
    error,
    notice,
    pendingSync: computed(() => Boolean(state.value.pendingSync)),
    summary,
    durationLabel,
    modalTitle,
    todayIso,
    phase,
    load,
    checkIn,
    checkOut,
    startBreak,
    endBreak,
  };
}
