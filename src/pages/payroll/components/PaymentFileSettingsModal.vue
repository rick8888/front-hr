<template>
  <Modal :model-value="open" :title="t('statutory.files.title')" size="xl" hide-footer @update:model-value="$emit('update:open', $event)">
    <div v-if="open" class="space-y-6 text-sm">
      <p class="text-neutral-600">{{ t("statutory.files.intro") }}</p>
      <div v-if="error" class="rounded-lg border border-error-200 bg-error-50 px-4 py-3 text-error-700" role="alert">{{ error }}</div>
      <div v-if="saved" class="rounded-lg border border-success-200 bg-success-50 px-4 py-3 text-success-800" role="status">{{ t("statutory.files.saved") }}</div>
      <p v-if="!settings" class="text-neutral-500">{{ t("statutory.common.loading") }}</p>

      <template v-else>
        <!-- Formats par défaut -->
        <section class="space-y-3">
          <h3 class="font-semibold text-neutral-900">{{ t("statutory.files.defaults") }}</h3>
          <div class="grid gap-3 sm:grid-cols-2">
            <label>
              <span class="mb-1 block text-neutral-700">{{ t("statutory.batches.method.bank") }}</span>
              <select v-model="form.defaults.bank" class="input-base w-full">
                <option v-for="f in formatsFor('bank')" :key="f.key" :value="f.key">{{ f.label }}</option>
              </select>
            </label>
            <label v-for="op in OPERATORS" :key="op.id">
              <span class="mb-1 block text-neutral-700">{{ op.label }}</span>
              <select v-model="form.defaults.mobile_money[op.id]" class="input-base w-full">
                <option v-for="f in formatsFor('mobile_money', op.id)" :key="f.key" :value="f.key">{{ f.label }}</option>
              </select>
            </label>
          </div>
        </section>

        <!-- Donneur d'ordre ISO 20022 -->
        <section class="space-y-3">
          <h3 class="font-semibold text-neutral-900">{{ t("statutory.files.debtor") }}</h3>
          <p class="text-xs text-neutral-500">{{ t("statutory.files.debtorHelp") }}</p>
          <div class="grid gap-3 sm:grid-cols-3">
            <label>
              <span class="mb-1 block text-neutral-700">{{ t("statutory.files.debtorName") }}</span>
              <input v-model="form.debtor.name" type="text" maxlength="70" class="input-base w-full" />
            </label>
            <label>
              <span class="mb-1 block text-neutral-700">{{ t("statutory.files.debtorAccount") }}</span>
              <input v-model="form.debtor.account" type="text" maxlength="34" class="input-base w-full font-mono" />
            </label>
            <label>
              <span class="mb-1 block text-neutral-700">{{ t("statutory.files.debtorBic") }}</span>
              <input v-model="form.debtor.bic" type="text" maxlength="11" class="input-base w-full font-mono uppercase" />
            </label>
          </div>
        </section>

        <!-- Formats personnalisés -->
        <section class="space-y-3">
          <div class="flex items-center justify-between">
            <h3 class="font-semibold text-neutral-900">{{ t("statutory.files.custom") }}</h3>
            <button type="button" class="font-medium text-secondary-600 hover:underline" @click="addCustom">{{ t("statutory.files.addCustom") }}</button>
          </div>
          <p class="text-xs text-neutral-500">{{ t("statutory.files.customHelp") }}</p>
          <div v-for="(f, index) in form.custom" :key="index" class="space-y-3 rounded-lg border border-neutral-200 p-3">
            <div class="grid gap-3 sm:grid-cols-6">
              <label class="sm:col-span-2">
                <span class="mb-1 block text-neutral-700">{{ t("statutory.files.name") }}</span>
                <input v-model="f.label" type="text" required maxlength="80" class="input-base w-full" />
              </label>
              <label>
                <span class="mb-1 block text-neutral-700">{{ t("statutory.batches.method") }}</span>
                <select v-model="f.method" class="input-base w-full">
                  <option value="bank">{{ t("statutory.batches.method.bank") }}</option>
                  <option value="mobile_money">{{ t("statutory.batches.method.mobile_money") }}</option>
                </select>
              </label>
              <label>
                <span class="mb-1 block text-neutral-700">{{ t("statutory.files.delimiter") }}</span>
                <select v-model="f.delimiter" class="input-base w-full">
                  <option value=";">;</option>
                  <option value=",">,</option>
                  <option value="|">|</option>
                  <option value="\t">{{ t("statutory.files.tab") }}</option>
                </select>
              </label>
              <label>
                <span class="mb-1 block text-neutral-700">{{ t("statutory.files.decimal") }}</span>
                <select v-model="f.decimal" class="input-base w-full">
                  <option value=".">1500.50</option>
                  <option value=",">1500,50</option>
                </select>
              </label>
              <label v-if="f.method === 'mobile_money'">
                <span class="mb-1 block text-neutral-700">{{ t("statutory.files.phone") }}</span>
                <select v-model="f.phone_format" class="input-base w-full">
                  <option v-for="p in settings.phone_formats" :key="p" :value="p">{{ t(`statutory.files.phone.${p}`) }}</option>
                </select>
              </label>
            </div>
            <label class="flex items-center gap-2 text-neutral-700">
              <input v-model="f.header" type="checkbox" class="rounded border-neutral-300" />
              {{ t("statutory.files.header") }}
            </label>
            <div class="space-y-2">
              <div v-for="(column, ci) in f.columns" :key="ci" class="flex flex-wrap items-center gap-2">
                <span class="w-6 text-right text-xs text-neutral-400">{{ ci + 1 }}</span>
                <input v-model="column.header" type="text" maxlength="60" class="input-base w-48" :aria-label="t('statutory.files.columnHeader')" :placeholder="t('statutory.files.columnHeader')" />
                <select v-model="column.field" class="input-base w-60" :aria-label="t('statutory.files.columnField')">
                  <option v-for="(label, key) in settings.fields" :key="key" :value="key">{{ label }}</option>
                </select>
                <button type="button" class="text-xs text-neutral-500 hover:text-neutral-800" :disabled="ci === 0" @click="move(f, ci, -1)">↑</button>
                <button type="button" class="text-xs text-neutral-500 hover:text-neutral-800" :disabled="ci === f.columns.length - 1" @click="move(f, ci, 1)">↓</button>
                <button type="button" class="text-xs text-error-600 hover:underline" @click="f.columns.splice(ci, 1)">{{ t("statutory.files.remove") }}</button>
              </div>
              <button type="button" class="text-xs font-medium text-secondary-600 hover:underline" @click="f.columns.push({ header: '', field: 'amount' })">{{ t("statutory.files.addColumn") }}</button>
            </div>
            <div class="flex justify-end">
              <button type="button" class="text-xs text-error-600 hover:underline" @click="form.custom.splice(index, 1)">{{ t("statutory.files.removeFormat") }}</button>
            </div>
          </div>
        </section>

        <!-- Formats livrés -->
        <details>
          <summary class="cursor-pointer font-semibold text-neutral-900">{{ t("statutory.files.builtIn") }}</summary>
          <ul class="mt-2 space-y-1 text-xs text-neutral-600">
            <li v-for="f in settings.formats.filter((x) => x.built_in)" :key="f.key">
              <strong class="text-neutral-800">{{ f.label }}</strong> — {{ f.source }}
            </li>
          </ul>
        </details>

        <div class="flex justify-end gap-3">
          <button type="button" class="btn-outline" :disabled="busy" @click="$emit('update:open', false)">{{ t("statutory.common.cancel") }}</button>
          <button type="button" class="btn-primary" :disabled="busy" @click="save">{{ t("statutory.files.save") }}</button>
        </div>
      </template>
    </div>
  </Modal>
</template>

<script setup>
import { reactive, ref, watch } from "vue";
import Modal from "../../../components/common/Modal.vue";
import { MOBILE_MONEY_OPERATORS } from "../../../config/mobileMoneyOperators.js";
import { useI18n } from "../../../i18n/index.js";
import { parseApiError } from "../../../utils/apiErrors.js";
import { paymentBatchApi } from "../services/statutory.api.service.js";

/** Formats des fichiers de paiement (3.3) : défauts, donneur d'ordre, formats de la société. */
const props = defineProps({ open: { type: Boolean, default: false } });
const emit = defineEmits(["update:open", "saved"]);
const { t } = useI18n();
const OPERATORS = MOBILE_MONEY_OPERATORS;

const settings = ref(null);
const busy = ref(false);
const error = ref("");
const saved = ref(false);
const form = reactive({ defaults: { bank: "", mobile_money: {} }, debtor: { name: "", account: "", bic: "" }, custom: [] });

function formatsFor(method, operator = null) {
  return (settings.value?.formats ?? []).filter((f) => f.method === method && (!operator || !f.operator || f.operator === operator));
}

function fill(data) {
  settings.value = data;
  form.defaults = JSON.parse(JSON.stringify(data.defaults));
  form.debtor = { ...data.debtor };
  form.custom = data.formats
    .filter((f) => !f.built_in)
    .map((f) => ({ label: f.label, method: f.method, operator: f.operator, delimiter: f.delimiter, header: f.header, decimal: f.decimal, phone_format: f.phone_format, columns: f.columns.map((c) => ({ ...c })) }));
}

function addCustom() {
  form.custom.push({
    label: "",
    method: "bank",
    operator: null,
    delimiter: ";",
    header: true,
    decimal: ".",
    phone_format: "international",
    columns: [
      { header: "Compte", field: "account" },
      { header: "Nom", field: "beneficiary_name" },
      { header: "Montant", field: "amount" },
      { header: "Devise", field: "currency" },
    ],
  });
}

function move(format, index, step) {
  const [column] = format.columns.splice(index, 1);
  format.columns.splice(index + step, 0, column);
}

async function load() {
  error.value = "";
  saved.value = false;
  try {
    fill(await paymentBatchApi.fileSettings());
  } catch (e) {
    error.value = parseApiError(e);
  }
}

async function save() {
  busy.value = true;
  error.value = "";
  saved.value = false;
  try {
    // Les formats personnalisés d'abord : un format par défaut peut en dépendre.
    fill(await paymentBatchApi.saveFileSettings({ custom: form.custom, defaults: form.defaults, debtor: form.debtor }));
    saved.value = true;
    emit("saved", settings.value);
  } catch (e) {
    error.value = parseApiError(e);
  } finally {
    busy.value = false;
  }
}

watch(
  () => props.open,
  (open) => {
    if (open) load();
  },
  { immediate: true },
);
</script>
