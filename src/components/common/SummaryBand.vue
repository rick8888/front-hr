<template>
  <!-- Synthèse : une seule bande bordée, cellules séparées par des filets (pas de cartes). -->
  <section
    class="mb-4 grid gap-px overflow-hidden rounded-lg border border-neutral-200 bg-neutral-200"
    :class="gridClass"
    :aria-label="ariaLabel || undefined"
    :aria-busy="loading"
  >
    <div v-for="item in items" :key="item.key" class="min-w-0 bg-surface px-4 py-3">
      <p class="flex items-center gap-1.5 text-xs font-medium text-neutral-500">
        <span v-if="item.dot" class="h-1.5 w-1.5 shrink-0 rounded-full" :class="item.dot" aria-hidden="true" />
        <span class="truncate">{{ item.label }}</span>
      </p>
      <div v-if="loading" class="mt-1.5 h-6 w-16 animate-pulse rounded bg-neutral-100" />
      <p
        v-else
        class="mt-0.5 truncate text-lg font-semibold tabular-nums"
        :class="item.valueClass || 'text-neutral-900'"
      >
        {{ item.value }}
      </p>
      <p v-if="item.hint" class="truncate text-2xs text-neutral-500" :title="item.hint">{{ item.hint }}</p>
    </div>
  </section>
</template>

<script setup>
import { computed } from "vue";

/**
 * Bande de chiffres clés d'une page (2 à 5 valeurs).
 * items : [{ key, label, value, hint?, dot?: classe de couleur (ex. "bg-success-600"), valueClass? }]
 */
const props = defineProps({
  items: { type: Array, required: true },
  loading: { type: Boolean, default: false },
  ariaLabel: { type: String, default: "" },
});

const GRID = {
  1: "grid-cols-1",
  2: "grid-cols-2",
  3: "grid-cols-1 sm:grid-cols-3",
  4: "grid-cols-2 lg:grid-cols-4",
  5: "grid-cols-2 md:grid-cols-3 lg:grid-cols-5",
};

const gridClass = computed(() => GRID[Math.min(props.items.length, 5)] || GRID[4]);
</script>
