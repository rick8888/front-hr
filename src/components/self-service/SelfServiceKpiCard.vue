<template>
  <article class="panel min-w-0 px-4 py-3">
    <div class="flex items-center justify-between gap-2">
      <p class="truncate text-xs font-medium text-neutral-500">{{ title }}</p>
      <svg class="h-4 w-4 shrink-0" :class="toneStyle.icon" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path
          v-for="(d, i) in iconPaths"
          :key="i"
          :d="d"
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="2"
        />
      </svg>
    </div>
    <div v-if="loading" class="mt-1.5 h-6 w-16 animate-pulse rounded bg-neutral-100" aria-busy="true" />
    <p v-else class="mt-0.5 flex flex-wrap items-baseline gap-x-1.5">
      <span :class="['text-xl font-semibold tabular-nums', toneStyle.value]">{{ value }}</span>
      <span v-if="suffix" class="text-xs text-neutral-500">{{ suffix }}</span>
      <span v-if="note" :class="['text-xs font-medium', toneStyle.note]">({{ note }})</span>
    </p>
  </article>
</template>

<script setup>
import { computed } from "vue";

const props = defineProps({
  title: { type: String, required: true },
  value: { type: [Number, String], required: true },
  /** Affixe après la valeur (ex. « days »), sans parenthèses. */
  suffix: { type: String, default: "" },
  note: { type: String, default: "" },
  loading: { type: Boolean, default: false },
  icon: {
    type: String,
    default: "check",
    validator: (v) =>
      ["check", "x", "clock", "hourglass", "calendar", "user", "doc"].includes(v),
  },
  tone: {
    type: String,
    default: "neutral",
    validator: (v) =>
      ["success", "danger", "warning", "info", "secondary", "neutral"].includes(v),
  },
  /** Si false, la valeur reste en gris foncé (utile pour "Total"). */
  colorizeValue: { type: Boolean, default: true },
});

const TONES = {
  success: { icon: "text-success-600", note: "text-success-700", value: "text-success-700" },
  danger: { icon: "text-error-600", note: "text-error-700", value: "text-error-700" },
  warning: { icon: "text-warning-600", note: "text-warning-700", value: "text-warning-700" },
  info: { icon: "text-primary-600", note: "text-primary-700", value: "text-primary-700" },
  secondary: { icon: "text-primary-600", note: "text-primary-700", value: "text-primary-700" },
  neutral: { icon: "text-neutral-400", note: "text-neutral-500", value: "text-neutral-900" },
};

const ICONS = {
  check: ["M9 12l2 2 4-4", "M12 22a10 10 0 100-20 10 10 0 000 20z"],
  x: ["M15 9l-6 6M9 9l6 6", "M12 22a10 10 0 100-20 10 10 0 000 20z"],
  clock: ["M12 8v4l3 2", "M12 22a10 10 0 100-20 10 10 0 000 20z"],
  hourglass: [
    "M6 2h12M6 22h12",
    "M6 2v4a6 6 0 0012 0V2",
    "M18 22v-4a6 6 0 00-12 0v4",
  ],
  calendar: [
    "M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z",
  ],
  user: ["M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"],
  doc: [
    "M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z",
  ],
};

const toneStyle = computed(() => {
  const base = TONES[props.tone] || TONES.neutral;
  if (!props.colorizeValue) {
    return { ...base, value: TONES.neutral.value };
  }
  return base;
});

const iconPaths = computed(() => ICONS[props.icon] || ICONS.check);
</script>
