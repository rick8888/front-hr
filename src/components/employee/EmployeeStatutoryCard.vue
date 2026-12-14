<template>
  <div class="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm">
    <h3 class="mb-4 text-base font-semibold text-neutral-900">{{ t("statutory.employee.section") }}</h3>
    <p v-if="loading" class="text-sm text-neutral-500">{{ t("statutory.common.loading") }}</p>
    <form v-else class="grid grid-cols-1 gap-4 sm:grid-cols-2" @submit.prevent="save">
      <label class="text-sm">
        <span class="mb-1 block font-medium text-neutral-800">{{ t("statutory.employee.nationality") }}</span>
        <input v-model="form.nationality" maxlength="2" class="input-base w-full uppercase" :disabled="!canEdit" placeholder="CD" />
      </label>
      <label class="text-sm">
        <span class="mb-1 block font-medium text-neutral-800">{{ t("statutory.employee.maritalStatus") }}</span>
        <select v-model="form.marital_status" class="input-base w-full" :disabled="!canEdit">
          <option value="">—</option>
          <option v-for="m in MARITAL" :key="m" :value="m">{{ t(`statutory.employee.marital.${m}`) }}</option>
        </select>
      </label>
      <label class="inline-flex items-center gap-2 text-sm text-neutral-800 sm:col-span-2">
        <input v-model="form.is_expatriate" type="checkbox" class="rounded border-neutral-300" :disabled="!canEdit" />
        {{ t("statutory.employee.expatriate") }}
      </label>

      <label class="text-sm">
        <span class="mb-1 block font-medium text-neutral-800">{{ t("statutory.employee.paymentMethod") }}</span>
        <select v-model="form.payment_method" class="input-base w-full" :disabled="!canEdit">
          <option v-for="m in METHODS" :key="m" :value="m">{{ t(`statutory.batches.method.${m}`) }}</option>
        </select>
      </label>
      <label v-if="form.payment_method === 'bank'" class="text-sm">
        <span class="mb-1 block font-medium text-neutral-800">{{ t("statutory.employee.bankAccount") }}</span>
        <input v-model="form.bank_account" maxlength="64" class="input-base w-full font-mono" :disabled="!canEdit" />
      </label>
      <template v-if="form.payment_method === 'mobile_money'">
        <label class="text-sm">
          <span class="mb-1 block font-medium text-neutral-800">{{ t("statutory.employee.mobileOperator") }}</span>
          <select v-model="form.mobile_money_operator" class="input-base w-full" :disabled="!canEdit">
            <option value="">—</option>
            <option v-for="op in MOBILE_MONEY_OPERATORS" :key="op.id" :value="op.id">{{ op.label }}</option>
          </select>
        </label>
        <label class="text-sm">
          <span class="mb-1 block font-medium text-neutral-800">{{ t("statutory.employee.mobileNumber") }}</span>
          <input
            v-model="form.mobile_money_number"
            maxlength="40"
            class="input-base w-full font-mono"
            :disabled="!canEdit"
            :placeholder="operatorPlaceholder"
          />
        </label>
      </template>

      <p v-if="error" class="text-sm text-error-600 sm:col-span-2">{{ error }}</p>
      <p v-if="saved" class="text-sm text-success-700 sm:col-span-2">✓</p>
      <div v-if="canEdit" class="flex justify-end sm:col-span-2">
        <button type="submit" class="btn-primary" :disabled="saving">{{ t("statutory.common.save") }}</button>
      </div>
    </form>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from "vue";
import { MOBILE_MONEY_OPERATORS } from "../../config/mobileMoneyOperators.js";
import { useI18n } from "../../i18n/index.js";
import { employeesApiService } from "../../pages/employees/services/employees.api.service.js";
import { parseApiError } from "../../utils/apiErrors.js";

const props = defineProps({
  employeeId: { type: [Number, String], required: true },
  canEdit: { type: Boolean, default: false },
});

const { t } = useI18n();

const MARITAL = ["single", "married", "divorced", "widowed", "cohabiting"];
const METHODS = ["bank", "mobile_money", "cash"];

const loading = ref(false);
const saving = ref(false);
const saved = ref(false);
const error = ref("");
const form = reactive({
  nationality: "",
  is_expatriate: false,
  marital_status: "",
  payment_method: "bank",
  bank_account: "",
  mobile_money_operator: "",
  mobile_money_number: "",
});

const operatorPlaceholder = computed(
  () => MOBILE_MONEY_OPERATORS.find((op) => op.id === form.mobile_money_operator)?.phonePlaceholder ?? "+243"
);

async function load() {
  if (!props.employeeId) return;
  loading.value = true;
  error.value = "";
  try {
    const raw = await employeesApiService.fetchById(props.employeeId);
    Object.assign(form, {
      nationality: raw.nationality ?? "",
      is_expatriate: !!raw.is_expatriate,
      marital_status: raw.marital_status ?? "",
      payment_method: raw.payment_method || "bank",
      bank_account: raw.bank_account ?? "",
      mobile_money_operator: raw.mobile_money_operator ?? "",
      mobile_money_number: raw.mobile_money_number ?? "",
    });
  } catch (e) {
    error.value = parseApiError(e);
  } finally {
    loading.value = false;
  }
}

async function save() {
  saving.value = true;
  saved.value = false;
  error.value = "";
  try {
    await employeesApiService.update(props.employeeId, {
      nationality: form.nationality ? form.nationality.toUpperCase() : null,
      is_expatriate: form.is_expatriate,
      marital_status: form.marital_status || null,
      payment_method: form.payment_method,
      bank_account: form.payment_method === "bank" ? form.bank_account || null : null,
      mobile_money_operator: form.payment_method === "mobile_money" ? form.mobile_money_operator || null : null,
      mobile_money_number: form.payment_method === "mobile_money" ? form.mobile_money_number || null : null,
    });
    saved.value = true;
  } catch (e) {
    error.value = parseApiError(e);
  } finally {
    saving.value = false;
  }
}

watch(() => props.employeeId, load);
onMounted(load);
</script>
