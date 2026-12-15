<template>
  <div class="mx-auto max-w-7xl px-4 py-4 sm:px-8 sm:py-6">
    <div class="mb-6">
      <h1 class="text-xl font-semibold text-neutral-900 tracking-tight">{{ t("statutory.annual.title") }}</h1>
      <p class="mt-1 max-w-3xl text-sm text-neutral-600">{{ t("statutory.annual.subtitle") }}</p>
    </div>

    <form class="mb-6 flex flex-col gap-4 rounded-xl border border-neutral-200 bg-white p-4 shadow-sm sm:flex-row sm:items-end" @submit.prevent="load">
      <label class="text-sm">
        <span class="mb-1 block font-medium text-neutral-800">{{ t("statutory.annual.year") }}</span>
        <input v-model.number="year" type="number" min="2000" max="2100" required class="input-base w-32" />
      </label>
      <div class="flex gap-3">
        <button type="submit" class="btn-outline" :disabled="busy">{{ t("statutory.annual.load") }}</button>
        <button type="button" class="btn-primary" :disabled="busy || !book?.employees.length" @click="downloadCsv">{{ t("statutory.annual.csv") }}</button>
      </div>
    </form>

    <div v-if="error" class="mb-4 rounded-lg border border-error-200 bg-error-50 px-4 py-3 text-sm text-error-700">{{ error }}</div>
    <p v-if="busy" class="text-sm text-neutral-500">{{ t("statutory.common.loading") }}</p>

    <template v-if="book && !busy">
      <div v-if="book.warnings.length" class="mb-4 rounded-lg border border-warning-200 bg-warning-50 px-4 py-3 text-sm text-warning-800">
        <ul class="list-disc pl-5">
          <li v-for="w in book.warnings" :key="w">{{ w }}</li>
        </ul>
      </div>

      <div class="mb-4 flex gap-2 border-b border-neutral-200">
        <button
          v-for="tab in ['employees', 'months']"
          :key="tab"
          type="button"
          class="-mb-px border-b-2 px-4 py-2 text-sm font-medium"
          :class="view === tab ? 'border-secondary-600 text-secondary-700' : 'border-transparent text-neutral-500 hover:text-neutral-800'"
          @click="view = tab"
        >
          {{ t(tab === "employees" ? "statutory.annual.byEmployee" : "statutory.annual.byMonth") }}
        </button>
      </div>

      <div class="overflow-x-auto rounded-xl border border-neutral-200 bg-white shadow-sm">
        <table class="min-w-full divide-y divide-neutral-200 text-sm">
          <thead class="bg-neutral-50 text-xs font-semibold uppercase text-neutral-500">
            <tr>
              <th class="px-3 py-3 text-left">{{ t(view === "employees" ? "statutory.annual.employee" : "statutory.common.period") }}</th>
              <th class="px-3 py-3 text-right">{{ t(view === "employees" ? "statutory.annual.months" : "statutory.annual.payrolls") }}</th>
              <th class="px-3 py-3 text-right">{{ t("statutory.annual.gross") }}</th>
              <th class="px-3 py-3 text-right">{{ t("statutory.annual.taxable") }}</th>
              <th v-for="c in book.employee_tax_codes" :key="c.code" class="px-3 py-3 text-right">{{ c.label }}</th>
              <th class="px-3 py-3 text-right">{{ t("statutory.annual.net") }}</th>
              <th v-for="c in book.employer_tax_codes" :key="c.code" class="px-3 py-3 text-right">{{ c.label }} ({{ t("statutory.annual.employerShort") }})</th>
              <th class="px-3 py-3 text-right">{{ t("statutory.annual.employerCost") }}</th>
              <th v-if="view === 'employees'" class="px-3 py-3"></th>
            </tr>
          </thead>
          <tbody class="divide-y divide-neutral-100">
            <tr v-if="!rows.length">
              <td :colspan="columnCount" class="px-3 py-6 text-center text-neutral-500">{{ t("statutory.common.empty") }}</td>
            </tr>
            <tr v-for="row in rows" :key="row.employee_id || row.period">
              <td class="px-3 py-2">
                <template v-if="view === 'employees'">
                  <span class="font-medium text-neutral-900">{{ row.name }}</span>
                  <span class="block font-mono text-xs text-neutral-500">{{ row.matricule }}</span>
                </template>
                <span v-else class="font-medium text-neutral-900">{{ row.period }}</span>
              </td>
              <td class="px-3 py-2 text-right tabular-nums">{{ view === "employees" ? row.months : row.payrolls }}</td>
              <td class="px-3 py-2 text-right tabular-nums">{{ money(row.gross) }}</td>
              <td class="px-3 py-2 text-right tabular-nums">{{ money(row.taxable) }}</td>
              <td v-for="c in book.employee_tax_codes" :key="c.code" class="px-3 py-2 text-right tabular-nums">{{ money(row.employee_taxes[c.code]) }}</td>
              <td class="px-3 py-2 text-right font-semibold tabular-nums">{{ money(row.net) }}</td>
              <td v-for="c in book.employer_tax_codes" :key="c.code" class="px-3 py-2 text-right tabular-nums text-neutral-600">{{ money(row.employer_taxes[c.code]) }}</td>
              <td class="px-3 py-2 text-right tabular-nums">{{ money(row.employer_cost) }}</td>
              <td v-if="view === 'employees'" class="px-3 py-2 text-right">
                <button type="button" class="btn-outline whitespace-nowrap text-xs" :disabled="downloading === row.employee_id" @click="downloadCertificate(row)">
                  {{ t("statutory.annual.certificate") }}
                </button>
              </td>
            </tr>
          </tbody>
          <tfoot v-if="rows.length" class="bg-neutral-50 font-semibold">
            <tr>
              <td class="px-3 py-3">{{ t("statutory.annual.total") }} ({{ book.currency }})</td>
              <td class="px-3 py-3 text-right tabular-nums">{{ view === "employees" ? book.totals.employees : book.totals.payrolls }}</td>
              <td class="px-3 py-3 text-right tabular-nums">{{ money(book.totals.gross) }}</td>
              <td class="px-3 py-3 text-right tabular-nums">{{ money(book.totals.taxable) }}</td>
              <td v-for="c in book.employee_tax_codes" :key="c.code" class="px-3 py-3 text-right tabular-nums">{{ money(book.totals.employee_taxes[c.code]) }}</td>
              <td class="px-3 py-3 text-right tabular-nums">{{ money(book.totals.net) }}</td>
              <td v-for="c in book.employer_tax_codes" :key="c.code" class="px-3 py-3 text-right tabular-nums">{{ money(book.totals.employer_taxes[c.code]) }}</td>
              <td class="px-3 py-3 text-right tabular-nums">{{ money(book.totals.employer_cost) }}</td>
              <td v-if="view === 'employees'"></td>
            </tr>
          </tfoot>
        </table>
      </div>

      <p v-if="book.closed_periods.length" class="mt-3 text-xs text-neutral-500">
        {{ t("statutory.annual.closed", { months: book.closed_periods.join(", ") }) }}
      </p>
    </template>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from "vue";
import { useI18n } from "../../i18n/index.js";
import { parseApiError } from "../../utils/apiErrors.js";
import { annualSummaryApi } from "./services/statutory.api.service.js";

const { t } = useI18n();

const year = ref(new Date().getFullYear());
const book = ref(null);
const view = ref("employees");
const busy = ref(false);
const downloading = ref(null);
const error = ref("");

const rows = computed(() => (view.value === "employees" ? book.value?.employees : book.value?.months) || []);
const columnCount = computed(
  () => 6 + (book.value?.employee_tax_codes.length || 0) + (book.value?.employer_tax_codes.length || 0) + (view.value === "employees" ? 1 : 0),
);

function money(value) {
  return Number(value || 0).toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

async function load() {
  busy.value = true;
  error.value = "";
  try {
    book.value = await annualSummaryApi.book(year.value);
  } catch (e) {
    book.value = null;
    error.value = parseApiError(e);
  } finally {
    busy.value = false;
  }
}

async function downloadCsv() {
  error.value = "";
  try {
    await annualSummaryApi.downloadCsv(year.value);
  } catch (e) {
    error.value = parseApiError(e);
  }
}

async function downloadCertificate(row) {
  downloading.value = row.employee_id;
  error.value = "";
  try {
    await annualSummaryApi.downloadCertificate(row.employee_id, year.value, row.matricule);
  } catch (e) {
    error.value = parseApiError(e);
  } finally {
    downloading.value = null;
  }
}

onMounted(load);
</script>
