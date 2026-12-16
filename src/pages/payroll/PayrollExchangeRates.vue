<template>
  <div class="mx-auto max-w-6xl px-4 py-4 sm:px-8 sm:py-6">
    <div class="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <h1 class="text-xl font-semibold text-neutral-900 tracking-tight">{{ t("statutory.rates.title") }}</h1>
        <p class="mt-1 max-w-3xl text-sm text-neutral-600">{{ t("statutory.rates.subtitle") }}</p>
      </div>
      <div class="flex flex-wrap gap-2">
        <button v-if="auth.isSuperAdmin" type="button" class="btn-outline" :disabled="fetching" @click="fetchBcc">
          <RefreshCw class="h-4 w-4" :class="{ 'animate-spin': fetching }" aria-hidden="true" />
          {{ fetching ? t("statutory.rates.bccFetching") : t("statutory.rates.bccFetch") }}
        </button>
        <button type="button" class="btn-secondary" @click="openForm">+ {{ t("statutory.rates.add") }}</button>
      </div>
    </div>

    <p class="mb-4 rounded-lg border border-warning-200 bg-warning-50 px-4 py-3 text-sm text-warning-800">
      {{ t("statutory.rates.missingHint") }}
    </p>

    <p
      v-if="bccNotice"
      class="mb-4 rounded-lg border border-success-200 bg-success-50 px-4 py-3 text-sm text-success-800"
      role="status"
    >
      {{ bccNotice }}
    </p>

    <div v-if="error" class="mb-4 rounded-lg border border-error-200 bg-error-50 px-4 py-3 text-sm text-error-700">
      {{ error }}
    </div>

    <div class="overflow-x-auto rounded-xl border border-neutral-200 bg-white shadow-sm">
      <table class="min-w-full divide-y divide-neutral-200 text-sm">
        <thead class="bg-neutral-50 text-left text-xs font-semibold uppercase text-neutral-500">
          <tr>
            <th class="px-4 py-3">{{ t("statutory.rates.date") }}</th>
            <th class="px-4 py-3">{{ t("statutory.rates.rate") }}</th>
            <th class="px-4 py-3">{{ t("statutory.rates.source") }}</th>
            <th class="px-4 py-3"></th>
            <th class="px-4 py-3 text-right">{{ t("statutory.common.actions") }}</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-neutral-100">
          <tr v-if="loading">
            <td colspan="5" class="px-4 py-6 text-center text-neutral-500">{{ t("statutory.common.loading") }}</td>
          </tr>
          <tr v-else-if="!rates.length">
            <td colspan="5" class="px-4 py-6 text-center text-neutral-500">{{ t("statutory.common.empty") }}</td>
          </tr>
          <tr v-for="rate in rates" v-else :key="rate.id">
            <td class="px-4 py-3 text-neutral-800">{{ rate.rate_date }}</td>
            <td class="px-4 py-3 font-mono text-neutral-900">
              {{ t("statutory.rates.help", { base: rate.base_currency, rate: formatRate(rate.rate), quote: rate.quote_currency }) }}
            </td>
            <td class="px-4 py-3 text-neutral-600">{{ rate.source }}</td>
            <td class="px-4 py-3">
              <span
                class="rounded-full px-2 py-0.5 text-xs font-medium"
                :class="rate.is_official ? 'bg-primary-50 text-primary-800' : 'bg-neutral-100 text-neutral-700'"
              >
                {{ rate.is_official ? t("statutory.rates.official") : t("statutory.rates.own") }}
              </span>
            </td>
            <td class="px-4 py-3 text-right">
              <button
                v-if="canDelete(rate)"
                type="button"
                class="text-sm text-error-600 hover:underline"
                @click="askDelete(rate)"
              >
                {{ t("statutory.common.delete") }}
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <Modal v-model="formOpen" :title="t('statutory.rates.add')" hide-footer>
      <form class="grid grid-cols-1 gap-4 sm:grid-cols-2" @submit.prevent="save">
        <label class="text-sm">
          <span class="mb-1 block font-medium text-neutral-800">{{ t("statutory.rates.base") }}</span>
          <input v-model="form.base_currency" maxlength="3" required class="input-base w-full uppercase" />
        </label>
        <label class="text-sm">
          <span class="mb-1 block font-medium text-neutral-800">{{ t("statutory.rates.quote") }}</span>
          <input v-model="form.quote_currency" maxlength="3" required class="input-base w-full uppercase" />
        </label>
        <label class="text-sm">
          <span class="mb-1 block font-medium text-neutral-800">{{ t("statutory.rates.rate") }}</span>
          <input v-model.number="form.rate" type="number" step="0.00000001" min="0" required class="input-base w-full" />
        </label>
        <label class="text-sm">
          <span class="mb-1 block font-medium text-neutral-800">{{ t("statutory.rates.date") }}</span>
          <input v-model="form.rate_date" type="date" required class="input-base w-full" />
        </label>
        <label class="text-sm sm:col-span-2">
          <span class="mb-1 block font-medium text-neutral-800">{{ t("statutory.rates.source") }}</span>
          <input v-model="form.source" maxlength="40" class="input-base w-full" placeholder="BCC" />
        </label>
        <p class="text-xs text-neutral-500 sm:col-span-2">
          {{ t("statutory.rates.help", { base: form.base_currency || "—", rate: form.rate || "—", quote: form.quote_currency || "—" }) }}
        </p>
        <p v-if="formError" class="text-sm text-error-600 sm:col-span-2">{{ formError }}</p>
        <div class="flex justify-end gap-3 sm:col-span-2">
          <button type="button" class="btn-outline" @click="formOpen = false">{{ t("statutory.common.cancel") }}</button>
          <button type="submit" class="btn-primary" :disabled="saving">{{ t("statutory.common.save") }}</button>
        </div>
      </form>
    </Modal>

    <ConfirmDialog
      v-model="confirm.open"
      :message="confirm.message"
      :title="t('statutory.common.confirm')"
      :confirm-text="t('statutory.common.confirm')"
      :cancel-text="t('statutory.common.cancel')"
      variant="danger"
      :busy="confirm.busy"
      @confirm="runConfirm"
    />
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from "vue";
import { RefreshCw } from "lucide-vue-next";
import Modal from "../../components/common/Modal.vue";
import ConfirmDialog from "../../components/common/ConfirmDialog.vue";
import { useI18n } from "../../i18n/index.js";
import { useAuthStore } from "../../stores/authStore.js";
import { parseApiError } from "../../utils/apiErrors.js";
import { exchangeRateApi } from "./services/statutory.api.service.js";

const { t } = useI18n();
const auth = useAuthStore();

const rates = ref([]);
const loading = ref(false);
const error = ref("");
const formOpen = ref(false);
const saving = ref(false);
const formError = ref("");
const form = reactive({ base_currency: "USD", quote_currency: "CDF", rate: null, rate_date: today(), source: "BCC" });
const confirm = reactive({ open: false, message: "", busy: false, action: null });

function today() {
  return new Date().toISOString().slice(0, 10);
}

function formatRate(value) {
  return Number(value).toLocaleString("fr-FR", { maximumFractionDigits: 6 });
}

function canDelete(rate) {
  return !rate.is_official || auth.isSuperAdmin;
}

async function load() {
  loading.value = true;
  error.value = "";
  try {
    rates.value = await exchangeRateApi.list();
  } catch (e) {
    error.value = parseApiError(e);
  } finally {
    loading.value = false;
  }
}

const fetching = ref(false);
const bccNotice = ref("");

async function fetchBcc() {
  fetching.value = true;
  error.value = "";
  bccNotice.value = "";
  try {
    const result = await exchangeRateApi.fetchBcc();
    const saved = (result?.saved ?? []).map((r) => `1 ${r.currency} = ${formatRate(r.rate)} CDF`).join(" · ");
    bccNotice.value = t("statutory.rates.bccDone", { date: result?.date ?? "", rates: saved || "—" });
    if (result?.skipped?.length) {
      error.value = result.skipped.map((s) => `${s.currency} : ${s.reason}`).join(" ");
    }
    await load();
  } catch (e) {
    error.value = parseApiError(e);
  } finally {
    fetching.value = false;
  }
}

function openForm() {
  Object.assign(form, { base_currency: "USD", quote_currency: "CDF", rate: null, rate_date: today(), source: "BCC" });
  formError.value = "";
  formOpen.value = true;
}

async function save() {
  saving.value = true;
  formError.value = "";
  try {
    await exchangeRateApi.create({
      ...form,
      base_currency: form.base_currency.toUpperCase(),
      quote_currency: form.quote_currency.toUpperCase(),
    });
    formOpen.value = false;
    await load();
  } catch (e) {
    formError.value = parseApiError(e);
  } finally {
    saving.value = false;
  }
}

function askDelete(rate) {
  Object.assign(confirm, {
    open: true,
    message: t("statutory.rates.deleteConfirm"),
    action: async () => {
      await exchangeRateApi.remove(rate.id);
      await load();
    },
  });
}

async function runConfirm() {
  confirm.busy = true;
  try {
    await confirm.action?.();
    confirm.open = false;
  } catch (e) {
    error.value = parseApiError(e);
    confirm.open = false;
  } finally {
    confirm.busy = false;
  }
}

onMounted(load);
</script>
