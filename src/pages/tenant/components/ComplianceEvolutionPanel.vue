<template>
  <section class="space-y-6">
    <div class="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h2 class="text-base font-semibold text-neutral-900">Évolution paie & déclarations</h2>
        <p class="mt-1 text-xs text-neutral-500">
          Tendance alignée sur le mois de paie : masse salariale et déclarations du même mois de référence.
        </p>
      </div>
      <label class="text-sm font-medium text-neutral-700">
        Fenêtre
        <select
          v-model.number="months"
          class="ml-2 rounded-lg border border-neutral-300 px-3 py-2 text-sm"
          :disabled="loading"
          @change="load"
        >
          <option :value="6">6 mois</option>
          <option :value="12">12 mois</option>
          <option :value="24">24 mois</option>
        </select>
      </label>
    </div>

    <div
      v-if="error"
      class="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
    >
      {{ error }}
    </div>

    <div v-if="loading" class="py-16 text-center text-sm text-neutral-500">
      Chargement de l’évolution…
    </div>

    <template v-else-if="report">
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <article class="rounded-xl border border-neutral-200 bg-white p-4 shadow-sm">
          <p class="text-xs font-medium text-neutral-500">Masse brute (dernier mois)</p>
          <p class="mt-1 text-lg font-bold text-neutral-900">{{ formatAmount(report.kpis.latest_gross) }}</p>
        </article>
        <article class="rounded-xl border border-neutral-200 bg-white p-4 shadow-sm">
          <p class="text-xs font-medium text-neutral-500">Masse nette (dernier mois)</p>
          <p class="mt-1 text-lg font-bold text-neutral-900">{{ formatAmount(report.kpis.latest_net) }}</p>
        </article>
        <article class="rounded-xl border border-neutral-200 bg-white p-4 shadow-sm">
          <p class="text-xs font-medium text-neutral-500">Déclarations dues (dernier mois)</p>
          <p class="mt-1 text-lg font-bold text-neutral-900">{{ formatAmount(report.kpis.latest_declarations_due) }}</p>
        </article>
        <article class="rounded-xl border border-neutral-200 bg-white p-4 shadow-sm">
          <p class="text-xs font-medium text-neutral-500">Déclarations payées (dernier mois)</p>
          <p class="mt-1 text-lg font-bold text-neutral-900">{{ formatAmount(report.kpis.latest_declarations_paid) }}</p>
        </article>
      </div>

      <div class="rounded-2xl border border-neutral-200/80 bg-gradient-to-b from-white to-sky-50/40 p-4 shadow-sm sm:p-6">
        <div class="mb-2 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h3 class="text-sm font-semibold text-neutral-900">Masse salariale</h3>
            <p class="mt-0.5 text-[11px] text-neutral-500">Brut et net sur la période active</p>
          </div>
        </div>
        <ComplianceElegantLineChart
          title="Évolution de la masse salariale"
          :labels="chartLabels"
          :primary="grossSeries"
          :secondary="netSeries"
          primary-label="Brut"
          secondary-label="Net"
          primary-color="#0284c7"
          secondary-color="#059669"
        />
      </div>

      <div class="rounded-2xl border border-neutral-200/80 bg-gradient-to-b from-white to-violet-50/40 p-4 shadow-sm sm:p-6">
        <div class="mb-2 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h3 class="text-sm font-semibold text-neutral-900">Déclarations fiscales et sociales</h3>
            <p class="mt-0.5 text-[11px] text-neutral-500">Dû / payé rattachés au mois de paie déclaré</p>
          </div>
        </div>
        <ComplianceElegantLineChart
          title="Évolution des déclarations"
          :labels="chartLabels"
          :primary="dueSeries"
          :secondary="paidSeries"
          primary-label="Dû"
          secondary-label="Payé"
          primary-color="#7c3aed"
          secondary-color="#10b981"
        />
      </div>

      <div class="overflow-x-auto rounded-xl border border-neutral-200 bg-white shadow-sm">
        <table class="min-w-full divide-y divide-neutral-200 text-sm">
          <thead class="bg-neutral-50 text-left text-xs font-semibold uppercase text-neutral-500">
            <tr>
              <th class="px-4 py-3">Période</th>
              <th class="px-4 py-3">Brut</th>
              <th class="px-4 py-3">Net</th>
              <th class="px-4 py-3">Déclar. dues</th>
              <th class="px-4 py-3">Déclar. payées</th>
              <th class="px-4 py-3">Fiscal dû</th>
              <th class="px-4 py-3">Social dû</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-neutral-100">
            <tr v-for="row in visibleSeries" :key="row.period" class="text-neutral-700">
              <td class="px-4 py-3 font-medium text-neutral-900">{{ row.label }}</td>
              <td class="px-4 py-3">{{ formatAmount(row.payroll.gross) }}</td>
              <td class="px-4 py-3">{{ formatAmount(row.payroll.net) }}</td>
              <td class="px-4 py-3">{{ formatAmount(row.declarations.due_total) }}</td>
              <td class="px-4 py-3">{{ formatAmount(row.declarations.paid_total) }}</td>
              <td class="px-4 py-3">{{ formatAmount(row.declarations.fiscal_due) }}</td>
              <td class="px-4 py-3">{{ formatAmount(row.declarations.social_due) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p class="text-xs text-neutral-500">
        Devise : {{ report.currency || "—" }}.
        {{ report.notice || "Les déclarations mensuelles sont alignées sur le mois de paie, pas sur le mois d’échéance." }}
        Les mois sans activité en début de fenêtre sont masqués.
      </p>
    </template>
  </section>
</template>

<script setup>
import { computed, onMounted, ref, watch } from "vue";
import ComplianceElegantLineChart from "../../../components/compliance/ComplianceElegantLineChart.vue";
import { complianceDeclarationReportApiService } from "../services/compliance-declaration-report.api.service.js";
import { parseApiError } from "../../../utils/apiErrors.js";

const props = defineProps({
  active: { type: Boolean, default: false },
});

const months = ref(6);
const loading = ref(false);
const error = ref(null);
const report = ref(null);
const loadedOnce = ref(false);

const SHORT_MONTHS = [
  "janv.", "févr.", "mars", "avr.", "mai", "juin",
  "juil.", "août", "sept.", "oct.", "nov.", "déc.",
];

function shortLabel(period, fallback) {
  const match = /^(\d{4})-(\d{2})$/.exec(String(period || ""));
  if (!match) return fallback;
  return SHORT_MONTHS[Number(match[2]) - 1] ?? fallback;
}

function rowHasActivity(row) {
  return (
    Number(row?.payroll?.gross) > 0
    || Number(row?.payroll?.net) > 0
    || Number(row?.declarations?.due_total) > 0
    || Number(row?.declarations?.paid_total) > 0
  );
}

const visibleSeries = computed(() => {
  const series = report.value?.series ?? [];
  const firstActive = series.findIndex(rowHasActivity);
  if (firstActive <= 0) return series;
  return series.slice(firstActive);
});

const chartLabels = computed(() =>
  visibleSeries.value.map((row) => shortLabel(row.period, row.label)),
);
const grossSeries = computed(() => visibleSeries.value.map((row) => row.payroll.gross));
const netSeries = computed(() => visibleSeries.value.map((row) => row.payroll.net));
const dueSeries = computed(() => visibleSeries.value.map((row) => row.declarations.due_total));
const paidSeries = computed(() => visibleSeries.value.map((row) => row.declarations.paid_total));

function formatAmount(value) {
  const currency = report.value?.currency || undefined;
  return new Intl.NumberFormat("fr-FR", {
    style: currency ? "currency" : "decimal",
    currency: currency || undefined,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

async function load() {
  loading.value = true;
  error.value = null;
  try {
    report.value = await complianceDeclarationReportApiService.fetchEvolution({
      months: months.value,
    });
    loadedOnce.value = true;
  } catch (e) {
    error.value = parseApiError(e);
    report.value = null;
  } finally {
    loading.value = false;
  }
}

watch(
  () => props.active,
  (isActive) => {
    if (isActive && !loadedOnce.value && !loading.value) {
      load();
    }
  },
  { immediate: true },
);

onMounted(() => {
  if (props.active) load();
});
</script>
