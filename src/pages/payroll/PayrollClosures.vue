<template>
  <div class="mx-auto max-w-7xl px-4 py-4 sm:px-8 sm:py-6">
    <div class="mb-6">
      <h1 class="text-xl font-semibold text-neutral-900 tracking-tight">{{ t("statutory.closure.title") }}</h1>
      <p class="mt-1 max-w-3xl text-sm text-neutral-600">{{ t("statutory.closure.subtitle") }}</p>
    </div>

    <div class="mb-6 flex gap-2 border-b border-neutral-200">
      <button
        v-for="(labelKey, tab) in TABS"
        :key="tab"
        type="button"
        class="-mb-px border-b-2 px-4 py-2 text-sm font-medium"
        :class="activeTab === tab ? 'border-secondary-600 text-secondary-700' : 'border-transparent text-neutral-500 hover:text-neutral-800'"
        @click="activeTab = tab"
      >
        {{ t(labelKey) }}
      </button>
    </div>

    <div v-if="error" class="mb-4 rounded-lg border border-error-200 bg-error-50 px-4 py-3 text-sm text-error-700">{{ error }}</div>

    <!-- Clôture -->
    <section v-if="activeTab === 'closure'" class="space-y-6">
      <form class="flex flex-col gap-4 rounded-xl border border-neutral-200 bg-white p-4 shadow-sm sm:flex-row sm:items-end" @submit.prevent="loadStatus">
        <label class="text-sm">
          <span class="mb-1 block font-medium text-neutral-800">{{ t("statutory.common.period") }}</span>
          <input v-model="closurePeriod" type="month" required class="input-base" />
        </label>
        <button type="submit" class="btn-outline" :disabled="busy">{{ t("statutory.closure.check") }}</button>
      </form>

      <div v-if="status" class="rounded-xl border border-neutral-200 bg-white p-4 shadow-sm">
        <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p class="text-lg font-semibold text-neutral-900">{{ status.period }}</p>
            <p class="text-sm" :class="status.closed ? 'text-success-700' : 'text-neutral-600'">
              {{
                status.closed
                  ? t("statutory.closure.closed", { date: formatDate(status.closure.closed_at), user: status.closure.closer?.name || "—" })
                  : t("statutory.closure.open")
              }}
            </p>
          </div>
          <div class="flex gap-2">
            <button v-if="!status.closed" type="button" class="btn-primary" :disabled="busy || !status.can_close" @click="askClose">
              {{ t("statutory.closure.close") }}
            </button>
          </div>
        </div>

        <p class="mt-4 text-sm text-neutral-700">
          <span class="font-medium">{{ t("statutory.closure.counts") }} :</span>
          <span v-if="!Object.keys(status.counts).length"> 0</span>
          <span v-for="(n, st) in status.counts" :key="st" class="ml-2 rounded bg-neutral-100 px-2 py-0.5 text-xs">{{ st }} : {{ n }}</span>
        </p>
        <ul v-if="status.blockers.length && !status.closed" class="mt-3 list-disc pl-5 text-sm text-warning-800">
          <li v-for="b in status.blockers" :key="b">{{ b }}</li>
        </ul>

        <div v-if="status.closed" class="mt-4 flex flex-col gap-2 sm:flex-row sm:items-end">
          <label class="flex-1 text-sm">
            <span class="mb-1 block font-medium text-neutral-800">{{ t("statutory.closure.reopenReason") }}</span>
            <input v-model="reopenReason" type="text" class="input-base w-full" maxlength="500" />
          </label>
          <button type="button" class="btn-outline" :disabled="busy || reopenReason.trim().length < 5" @click="reopen(status.closure)">
            {{ t("statutory.closure.reopen") }}
          </button>
        </div>
      </div>

      <div class="rounded-xl border border-neutral-200 bg-white shadow-sm">
        <h2 class="border-b border-neutral-100 px-4 py-3 text-sm font-semibold text-neutral-900">{{ t("statutory.closure.history") }}</h2>
        <p v-if="!closures.length" class="px-4 py-6 text-center text-sm text-neutral-500">{{ t("statutory.common.empty") }}</p>
        <ul class="divide-y divide-neutral-100">
          <li v-for="c in closures" :key="c.id" class="flex flex-col gap-1 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
            <div>
              <span class="font-semibold text-neutral-900">{{ c.period }}</span>
              <span class="ml-2 text-neutral-600">{{ t("statutory.closure.closed", { date: formatDate(c.closed_at), user: c.closer?.name || "—" }) }}</span>
              <span class="ml-2 text-neutral-500">· {{ c.totals?.payrolls ?? 0 }} {{ t("statutory.closure.payrolls") }}</span>
              <p v-if="c.reopened_at" class="text-xs text-neutral-500">
                {{ t("statutory.closure.reopened", { date: formatDate(c.reopened_at), user: c.reopener?.name || "—", reason: c.reopen_reason }) }}
              </p>
            </div>
            <span v-if="!c.reopened_at" class="self-start rounded-full bg-success-50 px-3 py-1 text-xs font-semibold text-success-800">
              {{ t("statutory.closure.active") }}
            </span>
          </li>
        </ul>
      </div>
    </section>

    <!-- Rappels rétroactifs -->
    <section v-else class="space-y-6">
      <RetroBulkPanel
        v-if="activeTab === 'bulk'"
        :departments="departments"
        :source-period="monthOffset(-1)"
        :target-period="monthOffset(0)"
        @applied="loadAdjustments"
      />

      <form v-if="activeTab === 'retro'" class="grid grid-cols-1 gap-4 rounded-xl border border-neutral-200 bg-white p-4 shadow-sm sm:grid-cols-4" @submit.prevent="previewRetro">
        <label class="text-sm sm:col-span-2">
          <span class="mb-1 block font-medium text-neutral-800">{{ t("statutory.retro.employee") }}</span>
          <input v-model="employeeSearch" type="search" class="input-base mb-2 w-full" :placeholder="t('statutory.settlement.searchEmployee')" @input="debouncedSearch" />
          <select v-model="retroForm.employee_id" required class="input-base w-full">
            <option v-for="emp in employees" :key="emp.id" :value="emp.id">{{ emp.full_name }} — {{ emp.matricule }}</option>
          </select>
        </label>
        <label class="text-sm">
          <span class="mb-1 block font-medium text-neutral-800">{{ t("statutory.retro.sourcePeriod") }}</span>
          <input v-model="retroForm.source_period" type="month" required class="input-base w-full" />
        </label>
        <div class="flex items-end">
          <button type="submit" class="btn-outline w-full" :disabled="busy">{{ t("statutory.retro.preview") }}</button>
        </div>
      </form>

      <div v-if="activeTab === 'retro' && retroPreview" class="rounded-xl border border-neutral-200 bg-white p-4 shadow-sm">
        <div class="overflow-x-auto">
          <table class="min-w-full divide-y divide-neutral-200 text-sm">
            <thead class="bg-neutral-50 text-left text-xs font-semibold uppercase text-neutral-500">
              <tr>
                <th class="px-3 py-2">{{ t("statutory.retro.code") }}</th>
                <th class="px-3 py-2">{{ t("statutory.retro.taxable") }}</th>
                <th class="px-3 py-2 text-right">{{ t("statutory.retro.original") }}</th>
                <th class="px-3 py-2 text-right">{{ t("statutory.retro.recalculated") }}</th>
                <th class="px-3 py-2 text-right">{{ t("statutory.retro.delta") }}</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-neutral-100">
              <tr v-if="!retroPreview.lines.length">
                <td colspan="5" class="px-3 py-4 text-center text-neutral-500">{{ t("statutory.retro.noDelta") }}</td>
              </tr>
              <tr v-for="line in retroPreview.lines" :key="`${line.code}-${line.taxable}`">
                <td class="px-3 py-2">{{ line.label }} <span class="font-mono text-xs text-neutral-500">{{ line.code }}</span></td>
                <td class="px-3 py-2">{{ line.taxable ? "✓" : "—" }}</td>
                <td class="px-3 py-2 text-right tabular-nums">{{ money(line.original) }}</td>
                <td class="px-3 py-2 text-right tabular-nums">{{ money(line.recalculated) }}</td>
                <td class="px-3 py-2 text-right font-semibold tabular-nums" :class="line.delta < 0 ? 'text-error-700' : 'text-success-700'">{{ money(line.delta) }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="mt-4 grid grid-cols-1 gap-2 text-sm sm:grid-cols-3">
          <p>{{ t("statutory.retro.deltaTaxable") }} : <strong>{{ money(retroPreview.delta_taxable) }} {{ retroPreview.currency }}</strong></p>
          <p>{{ t("statutory.retro.deltaNonTaxable") }} : <strong>{{ money(retroPreview.delta_non_taxable) }} {{ retroPreview.currency }}</strong></p>
          <p v-if="retroPreview.already_applied.length" class="text-neutral-600">
            {{ t("statutory.retro.alreadyApplied") }} :
            <span v-for="a in retroPreview.already_applied" :key="a.id" class="mr-2">{{ a.target_period }} ({{ money(a.delta_taxable + a.delta_non_taxable) }})</span>
          </p>
        </div>
        <p class="mt-2 text-xs text-neutral-500">{{ retroPreview.rule_note }}</p>

        <form v-if="hasDelta" class="mt-4 grid grid-cols-1 gap-4 border-t border-neutral-100 pt-4 sm:grid-cols-4" @submit.prevent="applyRetro">
          <label class="text-sm">
            <span class="mb-1 block font-medium text-neutral-800">{{ t("statutory.retro.targetPeriod") }}</span>
            <input v-model="retroForm.target_period" type="month" required class="input-base w-full" />
          </label>
          <label class="text-sm sm:col-span-2">
            <span class="mb-1 block font-medium text-neutral-800">{{ t("statutory.retro.reason") }}</span>
            <input v-model="retroForm.reason" type="text" maxlength="500" class="input-base w-full" />
          </label>
          <div class="flex items-end">
            <button type="submit" class="btn-primary w-full" :disabled="busy">{{ t("statutory.retro.apply") }}</button>
          </div>
        </form>
      </div>

      <div class="rounded-xl border border-neutral-200 bg-white shadow-sm">
        <h2 class="border-b border-neutral-100 px-4 py-3 text-sm font-semibold text-neutral-900">{{ t("statutory.retro.list") }}</h2>
        <p v-if="!adjustments.length" class="px-4 py-6 text-center text-sm text-neutral-500">{{ t("statutory.common.empty") }}</p>
        <ul class="divide-y divide-neutral-100">
          <li v-for="a in adjustments" :key="a.id" class="flex flex-col gap-2 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p class="font-semibold text-neutral-900">
                {{ a.employee ? `${a.employee.first_name} ${a.employee.last_name} (${a.employee.matricule})` : `#${a.employee_id}` }}
              </p>
              <p class="text-neutral-600">
                {{ a.source_period }} → {{ a.target_period }} ·
                {{ money(Number(a.delta_taxable) + Number(a.delta_non_taxable)) }} {{ a.currency }}
                <span v-if="a.reason" class="text-neutral-500"> · {{ a.reason }}</span>
              </p>
              <p v-if="a.details?.target_payroll_to_regenerate" class="text-xs text-warning-700">
                {{ t("statutory.retro.regenerate", { period: a.target_period }) }}
              </p>
            </div>
            <div class="flex items-center gap-2">
              <span
                class="rounded-full px-3 py-1 text-xs font-semibold"
                :class="a.status === 'applied' ? 'bg-success-50 text-success-800' : 'bg-neutral-100 text-neutral-600'"
              >{{ t(`statutory.retro.status.${a.status}`) }}</span>
              <button v-if="a.status === 'applied'" type="button" class="btn-outline text-xs" :disabled="busy" @click="askCancel(a)">
                {{ t("statutory.common.cancel") }}
              </button>
            </div>
          </li>
        </ul>
      </div>
    </section>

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
import RetroBulkPanel from "./components/RetroBulkPanel.vue";
import { periodClosureApi, retroAdjustmentApi } from "./services/statutory.api.service.js";

const { t } = useI18n();

const TABS = {
  closure: "statutory.closure.tabClosure",
  retro: "statutory.closure.tabRetro",
  bulk: "statutory.bulk.tab",
};

function monthOffset(offset) {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

const activeTab = ref("closure");
const busy = ref(false);
const error = ref("");

const closurePeriod = ref(monthOffset(-1));
const status = ref(null);
const closures = ref([]);
const reopenReason = ref("");

const employees = ref([]);
const employeeSearch = ref("");
const departments = ref([]);
const retroForm = reactive({ employee_id: null, source_period: monthOffset(-2), target_period: monthOffset(0), reason: "" });
const retroPreview = ref(null);
const adjustments = ref([]);

const confirm = reactive({ open: false, message: "", busy: false, action: null });

const hasDelta = computed(() => retroPreview.value && (retroPreview.value.delta_taxable !== 0 || retroPreview.value.delta_non_taxable !== 0));

function money(value) {
  return Number(value || 0).toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatDate(value) {
  return value ? new Date(value).toLocaleDateString("fr-FR") : "—";
}

async function run(action) {
  busy.value = true;
  error.value = "";
  try {
    await action();
  } catch (e) {
    error.value = parseApiError(e);
  } finally {
    busy.value = false;
  }
}

function loadStatus() {
  return run(async () => {
    status.value = await periodClosureApi.status(closurePeriod.value);
  });
}

async function loadClosures() {
  closures.value = await periodClosureApi.list();
}

function askClose() {
  openConfirm(t("statutory.closure.confirmClose", { period: status.value.period }), async () => {
    await periodClosureApi.close(status.value.period);
    await Promise.all([loadStatus(), loadClosures()]);
  });
}

function reopen(closure) {
  return run(async () => {
    await periodClosureApi.reopen(closure.id, reopenReason.value.trim());
    reopenReason.value = "";
    status.value = await periodClosureApi.status(closurePeriod.value);
    await loadClosures();
  });
}

let searchTimer = null;
function debouncedSearch() {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(loadEmployees, 300);
}

async function loadEmployees() {
  try {
    employees.value = await employeesApiService.fetchAll({ search: employeeSearch.value || undefined });
  } catch (e) {
    error.value = parseApiError(e);
  }
}

async function loadAdjustments() {
  adjustments.value = await retroAdjustmentApi.list();
}

function previewRetro() {
  return run(async () => {
    retroPreview.value = await retroAdjustmentApi.preview({
      employee_id: retroForm.employee_id,
      source_period: retroForm.source_period,
    });
  });
}

function applyRetro() {
  return run(async () => {
    await retroAdjustmentApi.apply({ ...retroForm, reason: retroForm.reason || null });
    retroPreview.value = null;
    retroForm.reason = "";
    await loadAdjustments();
  });
}

function askCancel(adjustment) {
  openConfirm(t("statutory.retro.confirmCancel"), async () => {
    await retroAdjustmentApi.cancel(adjustment.id);
    await loadAdjustments();
  });
}

function openConfirm(message, action) {
  Object.assign(confirm, { open: true, message, action, busy: false });
}

async function runConfirm() {
  confirm.busy = true;
  error.value = "";
  try {
    await confirm.action();
    confirm.open = false;
  } catch (e) {
    error.value = parseApiError(e);
    confirm.open = false;
  } finally {
    confirm.busy = false;
  }
}

onMounted(() =>
  run(async () => {
    await Promise.all([loadClosures(), loadEmployees(), loadAdjustments()]);
    departments.value = [...new Set(employees.value.map((e) => e.department).filter(Boolean))].sort((a, b) => a.localeCompare(b));
    status.value = await periodClosureApi.status(closurePeriod.value);
  }),
);
</script>
