<template>
  <section class="space-y-6">
    <div class="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h2 class="text-base font-semibold text-neutral-900">{{ $t("scr.complianceEvolutionPanel.payroll_returns_trend") }}</h2>
        <p class="mt-1 text-xs text-neutral-500">
          {{ $t("scr.complianceEvolutionPanel.trend_aligned_on_the_payroll_month_payro") }}
        </p>
      </div>
      <label class="text-sm font-medium text-neutral-700">
        {{ $t("scr.complianceEvolutionPanel.window") }}
        <select
          v-model.number="months"
          class="ml-2 rounded-lg border border-neutral-300 px-3 py-2 text-sm"
          :disabled="loading"
          @change="load"
        >
          <option :value="6">{{ $t("scr.complianceEvolutionPanel.6_months") }}</option>
          <option :value="12">{{ $t("scr.complianceEvolutionPanel.12_months") }}</option>
          <option :value="24">{{ $t("scr.complianceEvolutionPanel.24_months") }}</option>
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
      {{ $t("scr.complianceEvolutionPanel.loading_the_trend") }}
    </div>

    <template v-else-if="report">
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <article class="rounded-xl border border-neutral-200 bg-white p-4 shadow-sm">
          <p class="text-xs font-medium text-neutral-500">{{ $t("scr.complianceEvolutionPanel.gross_payroll_last_month") }}</p>
          <p class="mt-1 text-lg font-bold text-neutral-900">{{ formatAmount(report.kpis.latest_gross) }}</p>
        </article>
        <article class="rounded-xl border border-neutral-200 bg-white p-4 shadow-sm">
          <p class="text-xs font-medium text-neutral-500">{{ $t("scr.complianceEvolutionPanel.net_payroll_last_month") }}</p>
          <p class="mt-1 text-lg font-bold text-neutral-900">{{ formatAmount(report.kpis.latest_net) }}</p>
        </article>
        <article class="rounded-xl border border-neutral-200 bg-white p-4 shadow-sm">
          <p class="text-xs font-medium text-neutral-500">{{ $t("scr.complianceEvolutionPanel.returns_due_last_month") }}</p>
          <p class="mt-1 text-lg font-bold text-neutral-900">{{ formatAmount(report.kpis.latest_declarations_due) }}</p>
        </article>
        <article class="rounded-xl border border-neutral-200 bg-white p-4 shadow-sm">
          <p class="text-xs font-medium text-neutral-500">{{ $t("scr.complianceEvolutionPanel.returns_paid_last_month") }}</p>
          <p class="mt-1 text-lg font-bold text-neutral-900">{{ formatAmount(report.kpis.latest_declarations_paid) }}</p>
        </article>
      </div>

      <div class="rounded-2xl border border-neutral-200/80 bg-gradient-to-b from-white to-sky-50/40 p-4 shadow-sm sm:p-6">
        <div class="mb-2 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h3 class="text-sm font-semibold text-neutral-900">{{ $t("scr.complianceEvolutionPanel.payroll") }}</h3>
            <p class="mt-0.5 text-[11px] text-neutral-500">{{ $t("scr.complianceEvolutionPanel.gross_and_net_over_the_active_period") }}</p>
          </div>
        </div>
        <ComplianceElegantLineChart
          :title="$t('scr.complianceEvolutionPanel.payroll_trend')"
          :labels="chartLabels"
          :primary="grossSeries"
          :secondary="netSeries"
          :primary-label="$t('scr.complianceEvolutionPanel.gross')"
          :secondary-label="$t('scr.complianceEvolutionPanel.net')"
          primary-color="#0284c7"
          secondary-color="#059669"
        />
      </div>

      <div class="rounded-2xl border border-neutral-200/80 bg-gradient-to-b from-white to-violet-50/40 p-4 shadow-sm sm:p-6">
        <div class="mb-2 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h3 class="text-sm font-semibold text-neutral-900">{{ $t("scr.complianceEvolutionPanel.tax_and_social_returns") }}</h3>
            <p class="mt-0.5 text-[11px] text-neutral-500">{{ $t("scr.complianceEvolutionPanel.due_paid_linked_to_the_declared_payroll") }}</p>
          </div>
        </div>
        <ComplianceElegantLineChart
          :title="$t('scr.complianceEvolutionPanel.returns_trend')"
          :labels="chartLabels"
          :primary="dueSeries"
          :secondary="paidSeries"
          :primary-label="$t('scr.complianceEvolutionPanel.due')"
          :secondary-label="$t('scr.complianceEvolutionPanel.paid')"
          primary-color="#7c3aed"
          secondary-color="#10b981"
        />
      </div>

      <div class="overflow-x-auto rounded-xl border border-neutral-200 bg-white shadow-sm">
        <table class="min-w-full divide-y divide-neutral-200 text-sm">
          <thead class="bg-neutral-50 text-left text-xs font-semibold uppercase text-neutral-500">
            <tr>
              <th class="px-4 py-3">{{ $t("scr.complianceEvolutionPanel.period") }}</th>
              <th class="px-4 py-3">{{ $t("scr.complianceEvolutionPanel.gross") }}</th>
              <th class="px-4 py-3">{{ $t("scr.complianceEvolutionPanel.net") }}</th>
              <th class="px-4 py-3">{{ $t("scr.complianceEvolutionPanel.returns_due") }}</th>
              <th class="px-4 py-3">{{ $t("scr.complianceEvolutionPanel.returns_paid") }}</th>
              <th class="px-4 py-3">{{ $t("scr.complianceEvolutionPanel.tax_due") }}</th>
              <th class="px-4 py-3">{{ $t("scr.complianceEvolutionPanel.social_due") }}</th>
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
        {{ $t("scr.complianceEvolutionPanel.currency") }} {{ report.currency || "—" }}.
        {{ report.notice || "Les déclarations mensuelles sont alignées sur le mois de paie, pas sur le mois d’échéance." }}
        {{ $t("scr.complianceEvolutionPanel.months_without_activity_at_the_start_of") }}
      </p>
    </template>
  </section>
</template>

<script setup>
import { getLocale } from "../../../i18n/index.js";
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

// Mois abrégés dans la langue de l'interface.
function shortMonth(index) {
  return new Intl.DateTimeFormat(getLocale() === "en" ? "en-GB" : "fr-FR", { month: "short" }).format(new Date(2000, index, 1));
}

function shortLabel(period, fallback) {
  const match = /^(\d{4})-(\d{2})$/.exec(String(period || ""));
  if (!match) return fallback;
  const index = Number(match[2]) - 1;
  return index >= 0 && index < 12 ? shortMonth(index) : fallback;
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
