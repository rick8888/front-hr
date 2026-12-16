<template>
  <section v-if="scenarios.length" class="rounded-xl border border-neutral-200 bg-white p-4 shadow-sm">
    <h2 class="mb-3 text-sm font-semibold text-neutral-900">{{ t("statutory.compare.title") }}</h2>
    <div class="overflow-x-auto">
      <table class="min-w-full divide-y divide-neutral-200 text-sm">
        <thead>
          <tr class="text-left align-top">
            <th class="py-2 pr-4"><span class="sr-only">{{ t("statutory.retro.code") }}</span></th>
            <th v-for="(s, i) in scenarios" :key="s.id" scope="col" class="px-3 py-2 text-right font-medium text-neutral-900">
              {{ t("statutory.compare.scenario", { number: i + 1 }) }}
              <button type="button" class="block w-full text-right text-xs font-normal text-neutral-500 hover:text-error-700" @click="emit('remove', s.id)">
                {{ t("statutory.compare.remove") }}
              </button>
            </th>
          </tr>
        </thead>
        <tbody class="divide-y divide-neutral-100">
          <tr v-for="row in rows" :key="row.label">
            <th scope="row" class="py-2 pr-4 text-left font-normal text-neutral-600">{{ row.label }}</th>
            <td
              v-for="s in scenarios"
              :key="s.id"
              class="whitespace-nowrap px-3 py-2 text-right tabular-nums"
              :class="row.strong ? 'font-semibold text-neutral-900' : 'text-neutral-700'"
            >
              {{ row.value(s) }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>

<script setup>
import { computed } from "vue";
import { useI18n } from "../../../i18n/index.js";

/** Simulations gardées à l'écran, côte à côte (montants dans la devise de chaque contrat). */
defineProps({ scenarios: { type: Array, default: () => [] } });
const emit = defineEmits(["remove"]);
const { t, locale } = useI18n();

function money(value, currency) {
  return `${Number(value || 0).toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`;
}

const contract = (key) => (s) => money(s.result[key], s.result.contract_currency);

const rows = computed(() => {
  void locale.value;
  return [
    { label: t("statutory.common.period"), value: (s) => s.result.period },
    { label: t("statutory.simulator.dependents"), value: (s) => s.input.dependents || 0 },
    { label: t("statutory.simulator.seniority"), value: (s) => s.input.seniority_years || 0 },
    { label: t("statutory.simulator.expatriate"), value: (s) => t(s.input.is_expatriate ? "statutory.compare.yes" : "statutory.compare.no") },
    { label: t("statutory.simulator.components"), value: (s) => s.componentNames.join(", ") || "—" },
    { label: t("statutory.simulator.baseSalary"), value: contract("base_salary") },
    { label: t("statutory.simulator.gross"), value: contract("gross_contract") },
    { label: t("statutory.simulator.netPaid"), value: contract("net_payment"), strong: true },
    { label: t("statutory.simulator.employerCost"), value: contract("employer_cost_contract"), strong: true },
  ];
});
</script>
