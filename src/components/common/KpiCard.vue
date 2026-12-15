<template>
  <div class="panel min-w-0 px-4 py-3">
    <div class="flex items-center justify-between gap-2">
      <p class="flex min-w-0 items-center gap-1.5 text-xs font-medium text-neutral-500">
        <span class="h-1.5 w-1.5 shrink-0 rounded-full" :class="palette.dot" aria-hidden="true" />
        <span class="truncate">{{ title }}</span>
      </p>
      <span
        v-if="$slots.icon"
        class="shrink-0 text-neutral-400 [&_svg]:h-4 [&_svg]:w-4"
        aria-hidden="true"
      >
        <slot name="icon" />
      </span>
    </div>

    <div v-if="loading" class="mt-1.5 h-6 w-16 animate-pulse rounded bg-neutral-100" aria-busy="true" />
    <p v-else class="mt-0.5 flex items-baseline gap-1.5">
      <span class="text-xl font-semibold tabular-nums text-neutral-900">{{ formattedValue }}</span>
      <span v-if="unitLabel" class="text-xs text-neutral-500">{{ unitLabel }}</span>
    </p>

    <div v-if="subtitle || hasChip" class="mt-0.5 flex items-center justify-between gap-2">
      <p class="truncate text-2xs text-neutral-500" :title="subtitle">{{ subtitle }}</p>
      <span v-if="hasChip" :class="palette.chip">{{ chipValue }}</span>
    </div>
  </div>
</template>

<script setup>
import { computed } from "vue";

const props = defineProps({
  title: { type: String, required: true },
  subtitle: { type: String, default: "" },
  unitLabel: { type: String, default: "Days" },
  value: { type: [Number, String], default: 0 },
  chipValue: { type: [Number, String, null], default: null },
  loading: { type: Boolean, default: false },
  tone: {
    type: String,
    default: "violet",
    validator: (v) => ["violet", "green", "blue", "red", "neutral"].includes(v),
  },
});

/** Le ton ne colore plus qu'une pastille et le compteur annexe. */
const TONES = {
  violet: { dot: "bg-primary-600", chip: "badge-primary" },
  blue: { dot: "bg-primary-600", chip: "badge-primary" },
  green: { dot: "bg-success-600", chip: "badge-success" },
  red: { dot: "bg-error-600", chip: "badge-error" },
  neutral: { dot: "bg-neutral-400", chip: "badge-neutral" },
};

const palette = computed(() => TONES[props.tone] ?? TONES.violet);
const hasChip = computed(() => props.chipValue !== null && props.chipValue !== undefined);

const formattedValue = computed(() =>
  typeof props.value === "number"
    ? new Intl.NumberFormat("en-US").format(props.value)
    : props.value,
);
</script>
