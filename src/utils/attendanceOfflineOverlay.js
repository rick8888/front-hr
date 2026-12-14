/**
 * Applique à l'état de pointage affiché les pointages faits hors connexion
 * et pas encore envoyés, pour que l'agent voie tout de suite qu'il est
 * « pointé » même sans réseau.
 */

function pad(n) {
  return String(n).padStart(2, "0");
}

function localDay(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function localClock(date) {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/**
 * @param {object} state état issu de GET /attendance (voir useEmployeeWorkTimer)
 * @param {Array<{ type: string, capturedAt: string }>} events pointages en attente, du plus ancien au plus récent
 * @returns {object} nouvel état (l'original n'est pas modifié)
 */
export function applyPendingClockEvents(state, events = []) {
  let next = { ...state, pendingSync: false };

  for (const event of events) {
    const at = new Date(event.capturedAt);
    if (Number.isNaN(at.getTime())) continue;

    switch (event.type) {
      case "check_in":
        if (next.phase === "out" || (next.phase === "done" && next.todayIso !== localDay(at))) {
          next = {
            ...next,
            todayIso: localDay(at),
            phase: "in",
            checkIn: localClock(at),
            checkInRaw: at.toISOString(),
            checkOut: null,
            breakMinutes: 0,
            breakStartedAt: null,
            isOnBreak: false,
            pendingSync: true,
          };
        }
        break;
      case "break_start":
        if (next.phase === "in") {
          next = { ...next, phase: "break", isOnBreak: true, breakStartedAt: at.toISOString(), pendingSync: true };
        }
        break;
      case "break_end":
        if (next.phase === "break") {
          const started = Date.parse(next.breakStartedAt || "");
          const extra = Number.isFinite(started) ? Math.max(0, Math.floor((at.getTime() - started) / 60000)) : 0;
          next = {
            ...next,
            phase: "in",
            isOnBreak: false,
            breakStartedAt: null,
            breakMinutes: (Number(next.breakMinutes) || 0) + extra,
            pendingSync: true,
          };
        }
        break;
      case "check_out":
        if (next.phase === "in" || next.phase === "break") {
          next = { ...next, phase: "done", isOnBreak: false, breakStartedAt: null, checkOut: localClock(at), pendingSync: true };
        }
        break;
      default:
        break;
    }
  }

  return next;
}
