<template>
  <section class="rounded-xl border border-neutral-200 bg-white p-4 shadow-sm">
    <h3 class="mb-3 text-sm font-semibold text-neutral-800">{{ title }}</h3>
    <p v-if="!rows.length" class="text-sm text-neutral-500">—</p>
    <ul class="space-y-2">
      <li v-for="row in rows" :key="row.label ?? ''" class="text-sm">
        <div class="flex justify-between gap-2">
          <span class="truncate" :class="row.label ? 'text-neutral-700' : 'italic text-neutral-500'">{{ row.label ?? emptyLabel }}</span>
          <span class="tabular-nums font-medium text-neutral-900">{{ row.count }}</span>
        </div>
        <div class="mt-1 h-1.5 rounded-full bg-neutral-100">
          <div class="h-full rounded-full bg-secondary-500" :style="{ width: `${(row.count / total) * 100}%` }" />
        </div>
      </li>
    </ul>
  </section>
</template>

<script setup>
import { computed } from "vue";

/** Répartition des salariés présents en fin de période (site, département, contrat). */
const props = defineProps({
  title: { type: String, required: true },
  rows: { type: Array, default: () => [] },
  emptyLabel: { type: String, default: "—" },
});
const total = computed(() => Math.max(1, props.rows.reduce((sum, r) => sum + r.count, 0)));
</script>
