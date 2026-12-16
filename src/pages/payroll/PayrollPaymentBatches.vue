<template>
  <div class="mx-auto max-w-7xl px-4 py-4 sm:px-8 sm:py-6">
    <div class="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 class="text-xl font-semibold text-neutral-900 tracking-tight">{{ t("statutory.batches.title") }}</h1>
        <p class="mt-1 max-w-3xl text-sm text-neutral-600">{{ t("statutory.batches.subtitle") }}</p>
      </div>
      <button type="button" class="btn-outline" @click="filesOpen = true">{{ t("statutory.files.button") }}</button>
    </div>
    <PaymentFileSettingsModal v-model:open="filesOpen" @saved="fileSettings = $event" />

    <form
      class="mb-6 grid grid-cols-1 gap-4 rounded-xl border border-neutral-200 bg-white p-4 shadow-sm sm:grid-cols-4 sm:items-end"
      @submit.prevent="prepare"
    >
      <label class="text-sm">
        <span class="mb-1 block font-medium text-neutral-800">{{ t("statutory.common.period") }}</span>
        <input v-model="period" type="month" required class="input-base w-full" />
      </label>
      <label class="text-sm">
        <span class="mb-1 block font-medium text-neutral-800">{{ t("statutory.batches.method") }}</span>
        <select v-model="method" class="input-base w-full">
          <option v-for="m in METHODS" :key="m" :value="m">{{ t(`statutory.batches.method.${m}`) }}</option>
        </select>
      </label>
      <label v-if="method === 'mobile_money'" class="text-sm">
        <span class="mb-1 block font-medium text-neutral-800">{{ t("statutory.batches.operator") }}</span>
        <select v-model="operator" class="input-base w-full">
          <option value="">—</option>
          <option v-for="op in MOBILE_MONEY_OPERATORS" :key="op.id" :value="op.id">{{ op.label }}</option>
        </select>
      </label>
      <div :class="method === 'mobile_money' ? '' : 'sm:col-span-2'" class="flex justify-end">
        <button type="submit" class="btn-secondary" :disabled="preparing">{{ t("statutory.batches.prepare") }}</button>
      </div>
    </form>

    <div v-if="message" class="mb-4 rounded-lg border border-success-200 bg-success-50 px-4 py-3 text-sm text-success-800">
      {{ message }}
    </div>
    <div v-if="error" class="mb-4 rounded-lg border border-error-200 bg-error-50 px-4 py-3 text-sm text-error-700">
      {{ error }}
    </div>
    <div v-if="skipped.length" class="mb-4 rounded-lg border border-warning-200 bg-warning-50 px-4 py-3 text-sm text-warning-800">
      <p class="mb-1 font-semibold">{{ t("statutory.batches.skipped") }}</p>
      <ul class="list-disc pl-5">
        <li v-for="s in skipped" :key="s.employee_id">{{ s.matricule }} — {{ s.reason }}</li>
      </ul>
    </div>
    <div v-if="warnings.length" class="mb-4 rounded-lg border border-warning-200 bg-warning-50 px-4 py-3 text-sm text-warning-800">
      <p class="mb-1 font-semibold">{{ t("statutory.batches.warnings") }}</p>
      <ul class="list-disc pl-5">
        <li v-for="w in warnings" :key="w.employee_id">{{ w.matricule }} — {{ w.reason }}</li>
      </ul>
    </div>

    <div class="overflow-x-auto rounded-xl border border-neutral-200 bg-white shadow-sm">
      <table class="min-w-full divide-y divide-neutral-200 text-sm">
        <thead class="bg-neutral-50 text-left text-xs font-semibold uppercase text-neutral-500">
          <tr>
            <th class="px-4 py-3">{{ t("statutory.common.period") }}</th>
            <th class="px-4 py-3">{{ t("statutory.batches.method") }}</th>
            <th class="px-4 py-3">{{ t("statutory.batches.items") }}</th>
            <th class="px-4 py-3 text-right">{{ t("statutory.batches.total") }}</th>
            <th class="px-4 py-3">{{ t("statutory.common.status") }}</th>
            <th class="px-4 py-3 text-right">{{ t("statutory.common.actions") }}</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-neutral-100">
          <tr v-if="loading">
            <td colspan="6" class="px-4 py-6 text-center text-neutral-500">{{ t("statutory.common.loading") }}</td>
          </tr>
          <tr v-else-if="!batches.length">
            <td colspan="6" class="px-4 py-6 text-center text-neutral-500">{{ t("statutory.common.empty") }}</td>
          </tr>
          <template v-for="batch in batches" v-else :key="batch.id">
            <tr>
              <td class="px-4 py-3 text-neutral-800">{{ batch.period }}</td>
              <td class="px-4 py-3 text-neutral-800">
                {{ t(`statutory.batches.method.${batch.method}`) }}
                <span v-if="batch.operator" class="text-neutral-500">· {{ operatorLabel(batch.operator) }}</span>
              </td>
              <td class="px-4 py-3">
                <button type="button" class="text-secondary-600 hover:underline" @click="toggle(batch)">
                  {{ batch.items_count }} — {{ t("statutory.batches.details") }}
                </button>
              </td>
              <td class="px-4 py-3 text-right font-medium text-neutral-900">{{ formatAmount(batch.total_amount, batch.currency) }}</td>
              <td class="px-4 py-3">
                <span class="rounded-full px-2 py-0.5 text-xs font-medium" :class="STATUS_TONES[batch.status]">
                  {{ t(`statutory.batches.status.${batch.status}`) }}
                </span>
              </td>
              <td class="space-x-3 whitespace-nowrap px-4 py-3 text-right">
                <template v-if="batch.status !== 'cancelled'">
                  <select
                    v-if="formatsFor(batch).length > 1"
                    v-model="chosenFormat[batch.id]"
                    class="input-base inline-block w-56 py-1 text-xs"
                    :aria-label="t('statutory.files.format')"
                  >
                    <option :value="undefined">{{ t("statutory.files.defaultFormat") }}</option>
                    <option v-for="f in formatsFor(batch)" :key="f.key" :value="f.key">{{ f.label }}</option>
                  </select>
                  <button type="button" class="text-secondary-600 hover:underline" @click="download(batch)">
                    {{ t("statutory.batches.export") }}
                  </button>
                </template>
                <button
                  v-if="['draft', 'exported'].includes(batch.status)"
                  type="button"
                  class="text-success-700 hover:underline"
                  @click="ask(t('statutory.batches.markPaidConfirm'), () => paymentBatchApi.markPaid(batch.id))"
                >
                  {{ t("statutory.batches.markPaid") }}
                </button>
                <button
                  v-if="['draft', 'exported'].includes(batch.status)"
                  type="button"
                  class="text-error-600 hover:underline"
                  @click="ask(t('statutory.batches.cancelConfirm'), () => paymentBatchApi.cancel(batch.id))"
                >
                  {{ t("statutory.common.cancel") }}
                </button>
              </td>
            </tr>
            <tr v-if="expanded[batch.id]">
              <td colspan="6" class="bg-neutral-50 px-4 py-3">
                <table class="min-w-full text-xs">
                  <tbody>
                    <tr v-for="item in expanded[batch.id]" :key="item.id" class="border-b border-neutral-200 last:border-0">
                      <td class="py-1 pr-4 text-neutral-800">{{ item.beneficiary_name }}</td>
                      <td class="py-1 pr-4 font-mono text-neutral-600">{{ item.account || "—" }}</td>
                      <td class="py-1 pr-4 text-neutral-500">{{ item.reference }}</td>
                      <td class="py-1 text-right font-medium">{{ formatAmount(item.amount, item.currency) }}</td>
                    </tr>
                  </tbody>
                </table>
              </td>
            </tr>
          </template>
        </tbody>
      </table>
    </div>

    <ConfirmDialog
      v-model="confirm.open"
      :message="confirm.message"
      :title="t('statutory.common.confirm')"
      :confirm-text="t('statutory.common.confirm')"
      :cancel-text="t('statutory.common.cancel')"
      :busy="confirm.busy"
      @confirm="runConfirm"
    />
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from "vue";
import ConfirmDialog from "../../components/common/ConfirmDialog.vue";
import PaymentFileSettingsModal from "./components/PaymentFileSettingsModal.vue";
import { MOBILE_MONEY_OPERATORS } from "../../config/mobileMoneyOperators.js";
import { useI18n } from "../../i18n/index.js";
import { parseApiError } from "../../utils/apiErrors.js";
import { formatAmount, paymentBatchApi } from "./services/statutory.api.service.js";

const { t } = useI18n();

const METHODS = ["bank", "mobile_money", "cash"];
const STATUS_TONES = {
  draft: "bg-neutral-100 text-neutral-700",
  exported: "bg-primary-50 text-primary-800",
  paid: "bg-success-50 text-success-800",
  cancelled: "bg-error-50 text-error-700",
};

const period = ref(new Date().toISOString().slice(0, 7));
const method = ref("bank");
const operator = ref("");
const batches = ref([]);
const skipped = ref([]);
const warnings = ref([]);
const filesOpen = ref(false);
const fileSettings = ref(null);
/** Format choisi par lot (sinon format par défaut de la société). */
const chosenFormat = reactive({});

function formatsFor(batch) {
  return (fileSettings.value?.formats ?? []).filter(
    (f) => f.method === batch.method && (!batch.operator || !f.operator || f.operator === batch.operator),
  );
}
const expanded = reactive({});
const loading = ref(false);
const preparing = ref(false);
const error = ref("");
const message = ref("");
const confirm = reactive({ open: false, message: "", busy: false, action: null });

function operatorLabel(id) {
  return MOBILE_MONEY_OPERATORS.find((op) => op.id === id)?.label ?? id;
}

async function load() {
  loading.value = true;
  try {
    batches.value = await paymentBatchApi.list();
  } catch (e) {
    error.value = parseApiError(e);
  } finally {
    loading.value = false;
  }
}

async function prepare() {
  preparing.value = true;
  error.value = "";
  message.value = "";
  try {
    const result = await paymentBatchApi.prepare({
      period: period.value,
      method: method.value,
      operator: method.value === "mobile_money" && operator.value ? operator.value : null,
    });
    skipped.value = result.skipped;
    warnings.value = result.warnings;
    message.value = result.batches.length
      ? t("statutory.batches.created", { count: result.batches.length })
      : t("statutory.batches.none");
    await load();
  } catch (e) {
    error.value = parseApiError(e);
  } finally {
    preparing.value = false;
  }
}

async function toggle(batch) {
  if (expanded[batch.id]) {
    delete expanded[batch.id];
    return;
  }
  try {
    expanded[batch.id] = (await paymentBatchApi.show(batch.id)).items ?? [];
  } catch (e) {
    error.value = parseApiError(e);
  }
}

async function download(batch) {
  error.value = "";
  try {
    await paymentBatchApi.download(batch, chosenFormat[batch.id] ?? null);
    await load();
  } catch (e) {
    error.value = parseApiError(e);
  }
}

function ask(text, action) {
  Object.assign(confirm, { open: true, message: text, action });
}

async function runConfirm() {
  confirm.busy = true;
  error.value = "";
  try {
    await confirm.action?.();
    await load();
  } catch (e) {
    error.value = parseApiError(e);
  } finally {
    confirm.busy = false;
    confirm.open = false;
  }
}

onMounted(async () => {
  await load();
  fileSettings.value = await paymentBatchApi.fileSettings().catch(() => null);
});
</script>
