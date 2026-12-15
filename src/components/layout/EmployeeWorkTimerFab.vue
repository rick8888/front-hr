<template>
  <button
    type="button"
    :class="[
      'work-timer-fab group fixed right-0 top-1/2 z-[45] flex -translate-y-1/2 flex-col items-center gap-2 rounded-l-2xl px-2.5 py-4 text-white shadow-[0_4px_14px_rgba(5,150,105,0.45)] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2',
      fabClass,
      docked && 'work-timer-fab--docked',
    ]"
    :aria-label="ariaLabel"
    @click="open = true"
  >
    <span
      class="flex h-9 w-9 items-center justify-center rounded-full bg-white/20 ring-1 ring-white/30"
      :class="docked && 'max-lg:h-6 max-lg:w-6 max-lg:bg-transparent max-lg:ring-0'"
      aria-hidden="true"
    >
      <svg
        class="h-5 w-5 text-white"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="2.5"
          :d="fabIconPath"
        />
      </svg>
    </span>
    <span
      class="max-w-[4rem] text-center text-[11px] font-bold leading-tight tracking-tight"
      :class="docked && 'max-lg:text-[10px] max-lg:tabular-nums'"
    >
      {{ durationLabel }}
    </span>
  </button>

  <EmployeeAttendanceModal
    v-model="open"
    :today-iso="todayIso"
    :title="modalTitle"
    :phase="phase"
    :loading="loading"
    :acting="acting"
    :error="error"
    :notice="notice"
    :pending-sync="pendingSync"
    :summary="summary"
    @check-in="checkIn"
    @check-out="checkOut"
    @start-break="startBreak"
    @end-break="endBreak"
    @open="load"
  />
</template>

<script setup>
import { computed } from "vue";
import EmployeeAttendanceModal from "./EmployeeAttendanceModal.vue";
import { useEmployeeWorkTimer } from "../../composables/useEmployeeWorkTimer.js";
import { useI18n } from "../../i18n/index.js";

defineProps({
  /** Sur mobile, le bouton se place au centre de la barre d'onglets. */
  docked: { type: Boolean, default: false },
});

const { t } = useI18n();

const {
  open,
  loading,
  acting,
  error,
  notice,
  pendingSync,
  summary,
  durationLabel,
  modalTitle,
  todayIso,
  phase,
  checkIn,
  checkOut,
  startBreak,
  endBreak,
  load,
} = useEmployeeWorkTimer();

const ariaLabel = computed(() => {
  if (phase.value === "break") return t("ss.attendance.modal.ariaBreak");
  if (phase.value === "in") return t("ss.attendance.modal.ariaIn");
  if (phase.value === "done") return t("ss.attendance.modal.ariaOut");
  return t("ss.attendance.modal.ariaReady");
});

const fabClass = computed(() => {
  if (phase.value === "break") {
    return "bg-warning-500 hover:bg-warning-600 focus-visible:outline-warning-500 shadow-[0_4px_14px_rgba(245,158,11,0.45)]";
  }
  if (phase.value === "in") {
    return "bg-success-600 hover:bg-success-700 focus-visible:outline-success-600";
  }
  if (phase.value === "done") {
    return "bg-primary-600 hover:bg-primary-700 focus-visible:outline-primary-600 shadow-[0_4px_14px_rgba(2,132,199,0.45)]";
  }
  return "bg-warning-500 hover:bg-warning-600 focus-visible:outline-warning-500 shadow-[0_4px_14px_rgba(245,158,11,0.45)]";
});

const fabIconPath = computed(() => {
  if (phase.value === "break") return "M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z";
  if (phase.value === "in") return "M5 13l4 4L19 7";
  if (phase.value === "done") return "M9 12h12m0 0l-4-4m4 4l-4 4M3 4v16";
  return "M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z";
});
</script>
