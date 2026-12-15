<template>
  <div class="panel min-w-0 px-4 py-3">
    <p class="truncate text-xs font-medium text-neutral-500">{{ title }}</p>
    <template v-if="loading">
      <div class="mt-1.5 h-6 w-20 animate-pulse rounded bg-neutral-100" aria-busy="true" />
      <div class="mt-1.5 h-3 w-28 animate-pulse rounded bg-neutral-100" aria-hidden="true" />
    </template>
    <template v-else>
      <p class="mt-0.5 text-xl font-semibold tabular-nums text-neutral-900">{{ value }}</p>
      <div class="mt-0.5 flex items-center justify-between gap-2 text-2xs text-neutral-500">
        <span class="truncate">{{ updateDate }}</span>
        <span
          v-if="change"
          class="inline-flex items-center gap-1 font-medium"
          :class="changeDirection === 'up' ? 'text-success-700' : 'text-error-700'"
        >
          <TrendingUp v-if="changeDirection === 'up'" class="h-3.5 w-3.5" aria-hidden="true" />
          <TrendingDown v-else class="h-3.5 w-3.5" aria-hidden="true" />
          {{ change }}
        </span>
      </div>
    </template>
  </div>
</template>

<script setup>
import { TrendingDown, TrendingUp } from "lucide-vue-next";

defineProps({
  title: String,
  value: { type: [String, Number], default: "—" },
  change: String,
  updateDate: String,
  changeDirection: {
    type: String,
    default: "up",
  },
  loading: { type: Boolean, default: false },
});
</script>
