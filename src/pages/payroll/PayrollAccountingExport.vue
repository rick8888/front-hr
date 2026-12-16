<template>
  <div class="mx-auto max-w-7xl px-4 py-4 sm:px-8 sm:py-6">
    <div class="mb-6">
      <h1 class="text-xl font-semibold text-neutral-900 tracking-tight">{{ t("statutory.accounting.title") }}</h1>
      <p class="mt-1 max-w-3xl text-sm text-neutral-600">{{ t("statutory.accounting.subtitle") }}</p>
    </div>

    <form
      class="mb-6 flex flex-col gap-4 rounded-xl border border-neutral-200 bg-white p-4 shadow-sm sm:flex-row sm:items-end"
      @submit.prevent="load"
    >
      <label class="text-sm">
        <span class="mb-1 block font-medium text-neutral-800">{{ t("statutory.common.period") }}</span>
        <input v-model="period" type="month" required class="input-base" />
      </label>
      <div class="flex gap-3">
        <button type="submit" class="btn-outline" :disabled="loading">{{ t("statutory.accounting.preview") }}</button>
        <button type="button" class="btn-primary" :disabled="loading || !canDownload" @click="download">
          {{ t("statutory.accounting.download") }}
        </button>
        <button type="button" class="btn-outline" :aria-expanded="editingAccounts" @click="toggleAccounts">
          {{ t("statutory.accounts.open") }}
        </button>
      </div>
    </form>

    <p v-if="saved" class="mb-4 rounded-lg border border-success-200 bg-success-50 px-4 py-3 text-sm text-success-800" role="status">
      {{ t("statutory.accounts.saved") }}
    </p>
    <AccountingAccountsPanel v-if="editingAccounts" @saved="onAccountsSaved" @close="editingAccounts = false" />

    <div v-if="error" class="mb-4 rounded-lg border border-error-200 bg-error-50 px-4 py-3 text-sm text-error-700">{{ error }}</div>
    <p v-if="loading" class="text-sm text-neutral-500">{{ t("statutory.common.loading") }}</p>

    <template v-if="exportData && !loading">
      <div class="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p class="text-sm text-neutral-600">
          {{
            t("statutory.accounting.meta", {
              plan: exportData.plan,
              journal: exportData.journal,
              piece: exportData.piece,
              date: exportData.entry_date,
              count: exportData.payrolls_included,
              currency: exportData.currency,
            })
          }}
        </p>
        <span
          class="self-start rounded-full px-3 py-1 text-xs font-semibold"
          :class="exportData.totals.balanced ? 'bg-success-50 text-success-800' : 'bg-error-50 text-error-700'"
        >
          {{ exportData.totals.balanced ? t("statutory.accounting.balanced") : t("statutory.accounting.unbalanced") }}
        </span>
      </div>

      <div v-if="exportData.warnings.length" class="mb-4 rounded-lg border border-warning-200 bg-warning-50 px-4 py-3 text-sm text-warning-800">
        <p class="mb-1 font-semibold">{{ t("statutory.settlement.warnings") }}</p>
        <ul class="list-disc pl-5">
          <li v-for="w in exportData.warnings" :key="w">{{ w }}</li>
        </ul>
      </div>

      <div class="overflow-x-auto rounded-xl border border-neutral-200 bg-white shadow-sm">
        <table class="min-w-full divide-y divide-neutral-200 text-sm">
          <thead class="bg-neutral-50 text-left text-xs font-semibold uppercase text-neutral-500">
            <tr>
              <th class="px-4 py-3">{{ t("statutory.accounting.account") }}</th>
              <th class="px-4 py-3">{{ t("statutory.accounting.auxiliary") }}</th>
              <th class="px-4 py-3">{{ t("statutory.accounting.label") }}</th>
              <th class="px-4 py-3 text-right">{{ t("statutory.accounting.debit") }}</th>
              <th class="px-4 py-3 text-right">{{ t("statutory.accounting.credit") }}</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-neutral-100">
            <tr v-if="!exportData.entries.length">
              <td colspan="5" class="px-4 py-6 text-center text-neutral-500">{{ t("statutory.common.empty") }}</td>
            </tr>
            <tr v-for="entry in exportData.entries" :key="`${entry.account}|${entry.auxiliary || ''}`">
              <td class="px-4 py-2 font-mono text-neutral-900">{{ entry.account }}</td>
              <td class="px-4 py-2 font-mono text-neutral-600">{{ entry.auxiliary || "" }}</td>
              <td class="px-4 py-2 text-neutral-700">{{ entry.label }}</td>
              <td class="px-4 py-2 text-right tabular-nums">{{ entry.debit ? number(entry.debit) : "" }}</td>
              <td class="px-4 py-2 text-right tabular-nums">{{ entry.credit ? number(entry.credit) : "" }}</td>
            </tr>
          </tbody>
          <tfoot class="bg-neutral-50 font-semibold">
            <tr>
              <td colspan="3" class="px-4 py-3">{{ t("statutory.accounting.totals") }}</td>
              <td class="px-4 py-3 text-right tabular-nums">{{ number(exportData.totals.debit) }}</td>
              <td class="px-4 py-3 text-right tabular-nums">{{ number(exportData.totals.credit) }}</td>
            </tr>
          </tfoot>
        </table>
      </div>

      <p class="mt-3 text-xs text-neutral-500">{{ t("statutory.accounting.overrideHint") }}</p>
      <p v-if="exportData.plan_note" class="mt-1 text-xs text-neutral-400">{{ exportData.plan_note }}</p>
    </template>
  </div>
</template>

<script setup>
import { computed, ref } from "vue";
import { useI18n } from "../../i18n/index.js";
import { parseApiError } from "../../utils/apiErrors.js";
import AccountingAccountsPanel from "./components/AccountingAccountsPanel.vue";
import { accountingExportApi } from "./services/statutory.api.service.js";

const { t } = useI18n();

const lastMonth = new Date();
lastMonth.setDate(1);
lastMonth.setMonth(lastMonth.getMonth() - 1);

const period = ref(lastMonth.toISOString().slice(0, 7));
const exportData = ref(null);
const loading = ref(false);
const error = ref("");

const canDownload = computed(() => exportData.value?.period === period.value && exportData.value.entries.length > 0);

function number(value) {
  return Number(value).toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

const editingAccounts = ref(false);
const saved = ref(false);

function toggleAccounts() {
  editingAccounts.value = !editingAccounts.value;
  saved.value = false;
}

async function onAccountsSaved() {
  editingAccounts.value = false;
  saved.value = true;
  // L'écriture affichée utilisait les anciens comptes.
  if (exportData.value) await load();
}

async function load() {
  loading.value = true;
  error.value = "";
  try {
    exportData.value = await accountingExportApi.preview(period.value);
  } catch (e) {
    exportData.value = null;
    error.value = parseApiError(e);
  } finally {
    loading.value = false;
  }
}

async function download() {
  error.value = "";
  try {
    await accountingExportApi.downloadCsv(period.value);
  } catch (e) {
    error.value = parseApiError(e);
  }
}
</script>
