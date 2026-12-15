<template>
  <div class="mx-auto max-w-7xl px-4 py-4 sm:px-8 sm:py-6">
    <div class="mb-6">
      <h1 class="text-xl font-semibold text-neutral-900 tracking-tight">{{ t("statutory.settlement.title") }}</h1>
      <p class="mt-1 max-w-3xl text-sm text-neutral-600">{{ t("statutory.settlement.subtitle") }}</p>
    </div>

    <div class="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <!-- Sélection du salarié -->
      <aside class="rounded-xl border border-neutral-200 bg-white p-4 shadow-sm">
        <input
          v-model="search"
          type="search"
          class="input-base mb-3 w-full"
          :placeholder="t('statutory.settlement.searchEmployee')"
          @input="debouncedSearch"
        />
        <p v-if="loadingEmployees" class="text-sm text-neutral-500">{{ t("statutory.common.loading") }}</p>
        <ul class="max-h-[28rem] divide-y divide-neutral-100 overflow-y-auto">
          <li v-for="emp in employees" :key="emp.id">
            <button
              type="button"
              class="w-full px-2 py-2 text-left text-sm hover:bg-neutral-50"
              :class="selected?.id === emp.id ? 'bg-secondary-50 font-semibold text-secondary-800' : 'text-neutral-800'"
              @click="select(emp)"
            >
              {{ emp.full_name }}
              <span class="block text-xs font-normal text-neutral-500">{{ emp.matricule }} · {{ emp.job_title || "—" }}</span>
            </button>
          </li>
        </ul>
      </aside>

      <section class="space-y-6 lg:col-span-2">
        <p v-if="!selected" class="rounded-xl border border-dashed border-neutral-300 p-8 text-center text-sm text-neutral-500">
          {{ t("statutory.settlement.pickEmployee") }}
        </p>

        <template v-else>
          <form class="rounded-xl border border-neutral-200 bg-white p-4 shadow-sm" @submit.prevent="computePreview">
            <h2 class="mb-4 text-lg font-semibold text-neutral-900">{{ selected.full_name }}</h2>
            <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <label class="text-sm">
                <span class="mb-1 block font-medium text-neutral-800">{{ t("statutory.settlement.terminationDate") }}</span>
                <input v-model="form.termination_date" type="date" required class="input-base w-full" />
              </label>
              <label class="text-sm">
                <span class="mb-1 block font-medium text-neutral-800">{{ t("statutory.settlement.reason") }}</span>
                <select v-model="form.reason" class="input-base w-full">
                  <option v-for="r in REASONS" :key="r" :value="r">{{ t(`statutory.settlement.reason.${r}`) }}</option>
                </select>
              </label>
              <label class="mt-6 inline-flex items-center gap-2 text-sm text-neutral-800">
                <input v-model="form.notice_worked" type="checkbox" class="rounded border-neutral-300" />
                {{ t("statutory.settlement.noticeWorked") }}
              </label>
            </div>

            <details class="mt-4">
              <summary class="cursor-pointer text-sm font-medium text-neutral-700">{{ t("statutory.settlement.overrides") }}</summary>
              <div class="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-4">
                <label class="text-sm">
                  <span class="mb-1 block text-neutral-700">{{ t("statutory.settlement.noticeDays") }}</span>
                  <input v-model="form.notice_days" type="number" min="0" step="0.5" class="input-base w-full" />
                </label>
                <label class="text-sm">
                  <span class="mb-1 block text-neutral-700">{{ t("statutory.settlement.leaveDays") }}</span>
                  <input v-model="form.leave_days" type="number" min="0" step="0.5" class="input-base w-full" />
                </label>
                <label class="text-sm">
                  <span class="mb-1 block text-neutral-700">{{ t("statutory.settlement.severance") }}</span>
                  <input v-model="form.severance_amount" type="number" min="0" step="0.01" class="input-base w-full" />
                </label>
                <label class="text-sm">
                  <span class="mb-1 block text-neutral-700">{{ t("statutory.settlement.other") }}</span>
                  <input v-model="form.other_amount" type="number" min="0" step="0.01" class="input-base w-full" />
                </label>
                <label class="text-sm sm:col-span-4">
                  <span class="mb-1 block text-neutral-700">{{ t("statutory.settlement.notes") }}</span>
                  <textarea v-model="form.notes" rows="2" class="input-base w-full" />
                </label>
              </div>
            </details>

            <div class="mt-4 flex justify-end gap-3">
              <button type="submit" class="btn-outline" :disabled="busy">{{ t("statutory.settlement.preview") }}</button>
              <button type="button" class="btn-primary" :disabled="busy || !preview" @click="saveDraft">
                {{ t("statutory.settlement.saveDraft") }}
              </button>
            </div>
          </form>

          <div v-if="error" class="rounded-lg border border-error-200 bg-error-50 px-4 py-3 text-sm text-error-700">{{ error }}</div>

          <div v-if="preview" class="rounded-xl border border-neutral-200 bg-white p-4 shadow-sm">
            <dl class="grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-3">
              <div><dt class="text-neutral-500">{{ t("statutory.settlement.seniority") }}</dt><dd class="font-medium">{{ t("statutory.settlement.years", { n: preview.seniority_years }) }}</dd></div>
              <div><dt class="text-neutral-500">{{ t("statutory.settlement.reference") }}</dt><dd class="font-medium">{{ money(preview.average_monthly_salary) }}</dd></div>
              <div><dt class="text-neutral-500">{{ t("statutory.settlement.dailyRate") }}</dt><dd class="font-medium">{{ money(preview.daily_rate) }}</dd></div>
            </dl>
            <table class="mt-4 min-w-full text-sm">
              <tbody class="divide-y divide-neutral-100">
                <tr><td class="py-2">{{ t("statutory.settlement.noticeIndemnity") }} <span class="text-neutral-500">({{ preview.notice_days }} j)</span></td><td class="py-2 text-right">{{ money(preview.notice_indemnity) }}</td></tr>
                <tr><td class="py-2">{{ t("statutory.settlement.leaveIndemnity") }} <span class="text-neutral-500">({{ preview.leave_days }} j)</span></td><td class="py-2 text-right">{{ money(preview.leave_indemnity) }}</td></tr>
                <tr><td class="py-2">{{ t("statutory.settlement.severance") }}</td><td class="py-2 text-right">{{ money(preview.severance_indemnity) }}</td></tr>
                <tr><td class="py-2">{{ t("statutory.settlement.other") }}</td><td class="py-2 text-right">{{ money(preview.other_amount) }}</td></tr>
                <tr class="font-semibold"><td class="py-2">{{ t("statutory.settlement.totalGross") }}</td><td class="py-2 text-right">{{ money(preview.total_gross) }}</td></tr>
              </tbody>
            </table>
            <div v-if="warnings.length" class="mt-4 rounded-lg border border-warning-200 bg-warning-50 px-4 py-3 text-sm text-warning-800">
              <p class="mb-1 font-semibold">{{ t("statutory.settlement.warnings") }}</p>
              <ul class="list-disc pl-5"><li v-for="w in warnings" :key="w">{{ w }}</li></ul>
            </div>
            <p v-if="rulesNote" class="mt-3 text-xs text-neutral-500">{{ rulesNote }}</p>
          </div>

          <div class="rounded-xl border border-neutral-200 bg-white p-4 shadow-sm">
            <h3 class="mb-3 text-sm font-semibold uppercase text-neutral-500">{{ t("statutory.settlement.history") }}</h3>
            <p v-if="!history.length" class="text-sm text-neutral-500">{{ t("statutory.common.empty") }}</p>
            <table v-else class="min-w-full text-sm">
              <tbody class="divide-y divide-neutral-100">
                <tr v-for="s in history" :key="s.id">
                  <td class="py-2">{{ s.termination_date }} · {{ t(`statutory.settlement.reason.${s.reason}`) }}</td>
                  <td class="py-2 text-right font-medium">{{ formatAmount(s.total_gross, s.currency) }}</td>
                  <td class="py-2 pl-4"><span class="rounded-full bg-neutral-100 px-2 py-0.5 text-xs">{{ t(`statutory.settlement.status.${s.status}`) }}</span></td>
                  <td class="space-x-3 whitespace-nowrap py-2 text-right">
                    <button type="button" class="text-secondary-600 hover:underline" @click="downloadPdf(s)">PDF</button>
                    <button
                      v-if="s.status === 'draft'"
                      type="button"
                      class="text-success-700 hover:underline"
                      @click="ask(t('statutory.settlement.validateConfirm', { period: s.payroll_period }), () => finalSettlementApi.validate(s.id))"
                    >
                      {{ t("statutory.settlement.validate") }}
                    </button>
                    <button
                      v-if="s.status !== 'cancelled'"
                      type="button"
                      class="text-error-600 hover:underline"
                      @click="ask(t('statutory.settlement.cancelConfirm'), () => finalSettlementApi.cancel(s.id))"
                    >
                      {{ t("statutory.common.cancel") }}
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </template>
      </section>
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
import { computed, onMounted, reactive, ref } from "vue";
import ConfirmDialog from "../../components/common/ConfirmDialog.vue";
import { useI18n } from "../../i18n/index.js";
import { parseApiError } from "../../utils/apiErrors.js";
import { employeesApiService } from "../employees/services/employees.api.service.js";
import { finalSettlementApi, formatAmount } from "./services/statutory.api.service.js";

const { t } = useI18n();

const REASONS = ["dismissal", "resignation", "mutual_agreement", "end_of_contract", "retirement", "death"];

const search = ref("");
const employees = ref([]);
const loadingEmployees = ref(false);
const selected = ref(null);
const preview = ref(null);
const history = ref([]);
const busy = ref(false);
const error = ref("");
const confirm = reactive({ open: false, message: "", busy: false, action: null });
const form = reactive(emptyForm());

function emptyForm() {
  return {
    termination_date: new Date().toISOString().slice(0, 10),
    reason: "dismissal",
    notice_worked: false,
    notice_days: "",
    leave_days: "",
    severance_amount: "",
    other_amount: "",
    notes: "",
  };
}

const warnings = computed(() => preview.value?.details?.warnings ?? []);
const rulesNote = computed(() => preview.value?.details?.rules?.description ?? "");

function money(value) {
  return formatAmount(value, preview.value?.currency);
}

function payload() {
  const nullable = (v) => (v === "" || v === null ? null : Number(v));
  return {
    termination_date: form.termination_date,
    reason: form.reason,
    notice_worked: form.notice_worked,
    notice_days: nullable(form.notice_days),
    leave_days: nullable(form.leave_days),
    severance_amount: nullable(form.severance_amount),
    other_amount: nullable(form.other_amount),
    notes: form.notes || null,
  };
}

let searchTimer = null;
function debouncedSearch() {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(loadEmployees, 300);
}

async function loadEmployees() {
  loadingEmployees.value = true;
  try {
    employees.value = await employeesApiService.fetchAll({ search: search.value || undefined });
  } catch (e) {
    error.value = parseApiError(e);
  } finally {
    loadingEmployees.value = false;
  }
}

async function loadHistory() {
  if (!selected.value) return;
  history.value = await finalSettlementApi.list(selected.value.id);
}

async function select(emp) {
  selected.value = emp;
  preview.value = null;
  error.value = "";
  Object.assign(form, emptyForm(), emp.terminated_at ? { termination_date: emp.terminated_at } : {});
  try {
    await loadHistory();
  } catch (e) {
    error.value = parseApiError(e);
  }
}

async function computePreview() {
  busy.value = true;
  error.value = "";
  try {
    preview.value = await finalSettlementApi.preview(selected.value.id, payload());
  } catch (e) {
    preview.value = null;
    error.value = parseApiError(e);
  } finally {
    busy.value = false;
  }
}

async function saveDraft() {
  busy.value = true;
  error.value = "";
  try {
    await finalSettlementApi.create(selected.value.id, payload());
    await loadHistory();
  } catch (e) {
    error.value = parseApiError(e);
  } finally {
    busy.value = false;
  }
}

async function downloadPdf(settlement) {
  error.value = "";
  try {
    await finalSettlementApi.downloadPdf(settlement);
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
    await loadHistory();
  } catch (e) {
    error.value = parseApiError(e);
  } finally {
    confirm.busy = false;
    confirm.open = false;
  }
}

onMounted(loadEmployees);
</script>
