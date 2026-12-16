<template>
  <section class="overflow-x-auto rounded-xl border border-neutral-200 bg-white shadow-sm">
    <h3 class="px-4 pt-4 text-sm font-semibold text-neutral-800">{{ title }}</h3>
    <table class="mt-2 min-w-full divide-y divide-neutral-200 text-sm">
      <thead class="bg-neutral-50 text-xs font-semibold text-neutral-500">
        <tr>
          <th class="px-4 py-2 text-left"><span class="sr-only">{{ title }}</span></th>
          <th class="px-4 py-2 text-right">{{ t("reports.hr.employeesUnit") }}</th>
          <th class="px-4 py-2 text-right">{{ t("reports.hr.employerCost") }}</th>
          <th class="px-4 py-2 text-right">{{ t("reports.hr.averageCostShort") }}</th>
          <th class="px-4 py-2 text-right">{{ t("reports.hr.share") }}</th>
        </tr>
      </thead>
      <tbody class="divide-y divide-neutral-100">
        <tr v-if="!rows.length">
          <td colspan="5" class="px-4 py-6 text-center text-neutral-500">—</td>
        </tr>
        <tr v-for="row in rows" :key="row.label ?? ''">
          <th scope="row" class="px-4 py-2 text-left font-normal" :class="row.label ? 'text-neutral-800' : 'italic text-neutral-500'">{{ row.label ?? emptyLabel }}</th>
          <td class="px-4 py-2 text-right tabular-nums">{{ row.employees }}</td>
          <td class="px-4 py-2 text-right tabular-nums font-medium">{{ formatAmount(row.employer_cost, currency) }}</td>
          <td class="px-4 py-2 text-right tabular-nums">{{ formatAmount(row.average_monthly_cost, currency) }}</td>
          <td class="px-4 py-2 text-right tabular-nums text-neutral-600">{{ row.share.toLocaleString("fr-FR") }} %</td>
        </tr>
      </tbody>
    </table>
  </section>
</template>

<script setup>
import { useI18n } from "../../../i18n/index.js";
import { formatAmount } from "./format.js";

/** Coût employeur de la période par site ou par département. */
defineProps({
  title: { type: String, required: true },
  rows: { type: Array, default: () => [] },
  emptyLabel: { type: String, default: "—" },
  currency: { type: String, default: "" },
});
const { t } = useI18n();
</script>
