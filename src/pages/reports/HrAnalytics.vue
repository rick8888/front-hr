<template>
  <div class="mx-auto max-w-7xl px-4 py-4 sm:px-8 sm:py-6">
    <div class="mb-6">
      <h1 class="text-xl font-semibold tracking-tight text-neutral-900">{{ t("reports.hr.title") }}</h1>
      <p class="mt-1 max-w-3xl text-sm text-neutral-600">{{ t("reports.hr.subtitle") }}</p>
    </div>

    <form class="mb-6 flex flex-col gap-4 rounded-xl border border-neutral-200 bg-white p-4 shadow-sm sm:flex-row sm:items-end" @submit.prevent="load">
      <label class="text-sm">
        <span class="mb-1 block font-medium text-neutral-800">{{ t("reports.hr.from") }}</span>
        <input v-model="filters.from" type="month" required class="input-base" />
      </label>
      <label class="text-sm">
        <span class="mb-1 block font-medium text-neutral-800">{{ t("reports.hr.to") }}</span>
        <input v-model="filters.to" type="month" required class="input-base" />
      </label>
      <label class="text-sm">
        <span class="mb-1 block font-medium text-neutral-800">{{ t("reports.hr.currency") }}</span>
        <select v-model="filters.currency" class="input-base">
          <option v-for="c in CURRENCIES" :key="c" :value="c">{{ c }}</option>
        </select>
      </label>
      <button type="submit" class="btn-primary" :disabled="busy">{{ t("reports.hr.show") }}</button>
    </form>

    <div v-if="error" class="mb-4 rounded-lg border border-error-200 bg-error-50 px-4 py-3 text-sm text-error-700" role="alert">{{ error }}</div>
    <p v-if="busy" class="text-sm text-neutral-500">{{ t("common.loading") }}</p>

    <template v-if="data && !busy">
      <div v-if="data.warnings.length" class="mb-4 rounded-lg border border-warning-200 bg-warning-50 px-4 py-3 text-sm text-warning-800" role="status">
        <ul class="list-disc pl-5">
          <li v-for="w in data.warnings" :key="w">{{ w }}</li>
        </ul>
      </div>

      <!-- Effectif -->
      <h2 class="mb-3 text-sm font-semibold text-neutral-900">{{ t("reports.hr.workforce") }}</h2>
      <div class="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div v-for="k in workforceKpis" :key="k.label" class="rounded-xl border border-neutral-200 bg-white p-4 shadow-sm">
          <p class="text-xs text-neutral-500">{{ k.label }}</p>
          <p class="mt-1 text-2xl font-semibold tabular-nums text-neutral-900">{{ k.value }}</p>
          <p v-if="k.hint" class="mt-1 text-xs text-neutral-500">{{ k.hint }}</p>
        </div>
      </div>

      <div class="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <MonthlyBarChart
          :title="t('reports.hr.headcountChart')"
          :months="data.workforce.months.map((m) => ({ label: monthLabel(m.period), value: m.headcount }))"
          :y-label="t('reports.hr.employeesUnit')"
          bar-color-class="bg-secondary-500"
        />
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
          <BreakdownList :title="t('reports.hr.bySite')" :rows="data.workforce.by_site" :empty-label="t('reports.hr.noSite')" />
          <BreakdownList :title="t('reports.hr.byDepartment')" :rows="data.workforce.by_department" :empty-label="t('reports.hr.noDepartment')" />
          <BreakdownList :title="t('reports.hr.byContract')" :rows="data.workforce.by_contract" :empty-label="t('reports.hr.noContract')" />
        </div>
      </div>

      <!-- Masse salariale -->
      <template v-if="payroll">
        <h2 class="mb-3 text-sm font-semibold text-neutral-900">{{ t("reports.hr.payroll", { currency: data.currency }) }}</h2>
        <div class="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div v-for="k in payrollKpis" :key="k.label" class="rounded-xl border border-neutral-200 bg-white p-4 shadow-sm">
            <p class="text-xs text-neutral-500">{{ k.label }}</p>
            <p class="mt-1 text-xl font-semibold tabular-nums text-neutral-900">{{ k.value }}</p>
            <p v-if="k.hint" class="mt-1 text-xs text-neutral-500">{{ k.hint }}</p>
          </div>
        </div>

        <MonthlyBarChart
          class="mb-6"
          :title="t('reports.hr.costChart')"
          :legend="costScale.legend"
          :y-label="''"
          :months="payroll.months.map((m) => ({ label: monthLabel(m.period), value: Math.round((m.employer_cost / costScale.divisor) * 10) / 10 }))"
        />

        <div class="mb-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
          <CostTable :title="t('reports.hr.costBySite')" :rows="payroll.by_site" :empty-label="t('reports.hr.noSite')" :currency="data.currency" />
          <CostTable :title="t('reports.hr.costByDepartment')" :rows="payroll.by_department" :empty-label="t('reports.hr.noDepartment')" :currency="data.currency" />
        </div>
        <p class="text-xs text-neutral-500">{{ t("reports.hr.payrollNote") }}</p>
      </template>
      <p v-else class="text-sm text-neutral-500">{{ t("reports.hr.payrollHidden") }}</p>
    </template>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from "vue";
import MonthlyBarChart from "../../components/common/MonthlyBarChart.vue";
import { useI18n } from "../../i18n/index.js";
import { parseApiError } from "../../utils/apiErrors.js";
import BreakdownList from "./components/BreakdownList.vue";
import CostTable from "./components/CostTable.vue";
import { formatAmount } from "./components/format.js";
import { hrAnalyticsApi } from "./services/hrAnalytics.api.service.js";

/** Tableau de bord RH (3.1) : effectif, turnover, masse salariale et coût par site. */
const { t, locale } = useI18n();
const CURRENCIES = ["CDF", "USD"];

function monthOffset(offset) {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

const filters = reactive({ from: monthOffset(-11), to: monthOffset(0), currency: "CDF" });
const data = ref(null);
const busy = ref(false);
const error = ref("");

const payroll = computed(() => data.value?.payroll ?? null);

function monthLabel(period) {
  const [y, m] = period.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString(locale.value === "en" ? "en-GB" : "fr-FR", { month: "short", year: "2-digit" });
}

const percent = (v) => `${Number(v || 0).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} %`;
const money = (v) => formatAmount(v, data.value?.currency);

const workforceKpis = computed(() => {
  const w = data.value.workforce;
  return [
    { label: t("reports.hr.headcountEnd"), value: w.headcount_end, hint: t("reports.hr.headcountStart", { count: w.headcount_start }) },
    { label: t("reports.hr.hires"), value: w.hires },
    { label: t("reports.hr.exits"), value: w.exits },
    {
      label: t("reports.hr.turnover"),
      value: percent(w.turnover_rate),
      hint: t("reports.hr.turnoverHint", { rate: percent(w.annualised_turnover_rate), average: w.average_headcount }),
    },
  ];
});

const payrollKpis = computed(() => {
  const p = payroll.value;
  return [
    { label: t("reports.hr.gross"), value: money(p.totals.gross), hint: t("reports.hr.payslips", { count: p.totals.payrolls }) },
    { label: t("reports.hr.employerCharges"), value: money(p.totals.employer_charges) },
    { label: t("reports.hr.employerCost"), value: money(p.totals.employer_cost), hint: t("reports.hr.net", { amount: money(p.totals.net) }) },
    { label: t("reports.hr.averageCost"), value: money(p.average_monthly_cost), hint: t("reports.hr.averageCostHint") },
  ];
});

/** Barres en millions (ou milliers) pour garder des graduations lisibles. */
const costScale = computed(() => {
  const max = Math.max(0, ...(payroll.value?.months ?? []).map((m) => m.employer_cost));
  const currency = data.value?.currency ?? "";
  if (max >= 1e6) return { divisor: 1e6, legend: t("reports.hr.inMillions", { currency }) };
  if (max >= 1e3) return { divisor: 1e3, legend: t("reports.hr.inThousands", { currency }) };
  return { divisor: 1, legend: currency };
});

async function load() {
  busy.value = true;
  error.value = "";
  try {
    data.value = await hrAnalyticsApi.show({ ...filters });
  } catch (e) {
    data.value = null;
    error.value = parseApiError(e);
  } finally {
    busy.value = false;
  }
}

onMounted(load);
</script>
