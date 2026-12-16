<template>
  <section class="space-y-6">
    <form class="grid grid-cols-1 gap-4 rounded-xl border border-neutral-200 bg-white p-4 shadow-sm sm:grid-cols-4" @submit.prevent="preview">
      <p class="text-sm text-neutral-600 sm:col-span-4">{{ t("statutory.bulk.intro") }}</p>
      <label class="text-sm">
        <span class="mb-1 block font-medium text-neutral-800">{{ t("statutory.retro.sourcePeriod") }}</span>
        <input v-model="form.source_period" type="month" required class="input-base w-full" />
      </label>
      <label class="text-sm">
        <span class="mb-1 block font-medium text-neutral-800">{{ t("statutory.retro.targetPeriod") }}</span>
        <input v-model="form.target_period" type="month" required class="input-base w-full" />
      </label>
      <label class="text-sm">
        <span class="mb-1 block font-medium text-neutral-800">{{ t("statutory.bulk.department") }}</span>
        <select v-model="form.department" class="input-base w-full">
          <option value="">{{ t("statutory.bulk.allDepartments") }}</option>
          <option v-for="d in departments" :key="d" :value="d">{{ d }}</option>
        </select>
      </label>
      <div class="flex items-end">
        <button type="submit" class="btn-outline w-full" :disabled="busy">
          {{ busy ? t("statutory.common.loading") : t("statutory.bulk.preview") }}
        </button>
      </div>
    </form>

    <div v-if="error" class="rounded-lg border border-error-200 bg-error-50 px-4 py-3 text-sm text-error-700" role="alert">{{ error }}</div>

    <div v-if="outcome" class="rounded-lg border border-success-200 bg-success-50 px-4 py-3 text-sm text-success-800" role="status">
      <p class="font-medium">{{ t("statutory.bulk.done", { count: outcome.applied, period: outcome.period }) }}</p>
      <ul v-if="outcome.skipped.length" class="mt-1 list-disc pl-5 text-warning-800">
        <li v-for="s in outcome.skipped" :key="s.employee_id">{{ s.name }} ({{ s.matricule }}) : {{ s.reason }}</li>
      </ul>
    </div>

    <div v-if="result" class="rounded-xl border border-neutral-200 bg-white p-4 shadow-sm">
      <p class="mb-3 text-sm text-neutral-600">
        {{ t("statutory.bulk.summary", { examined: result.examined, found: result.employees.length, unchanged: result.unchanged }) }}
      </p>

      <template v-if="result.employees.length">
        <div class="overflow-x-auto">
          <table class="min-w-full divide-y divide-neutral-200 text-sm">
            <thead class="bg-neutral-50 text-left text-xs font-semibold text-neutral-500">
              <tr>
                <th class="px-3 py-2">
                  <input v-model="allSelected" type="checkbox" class="rounded border-neutral-300" :aria-label="t('statutory.bulk.selectAll')" />
                </th>
                <th class="px-3 py-2">{{ t("statutory.retro.employee") }}</th>
                <th class="px-3 py-2 text-right">{{ t("statutory.retro.deltaTaxable") }}</th>
                <th class="px-3 py-2 text-right">{{ t("statutory.retro.deltaNonTaxable") }}</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-neutral-100">
              <tr v-for="row in result.employees" :key="row.employee_id">
                <td class="px-3 py-2">
                  <input
                    v-model="selected"
                    type="checkbox"
                    class="rounded border-neutral-300"
                    :value="row.employee_id"
                    :disabled="!!row.blocked"
                    :aria-label="row.name"
                  />
                </td>
                <td class="px-3 py-2">
                  {{ row.name }} <span class="font-mono text-xs text-neutral-500">{{ row.matricule }}</span>
                  <span v-if="row.department" class="text-xs text-neutral-500"> · {{ row.department }}</span>
                  <p v-if="row.blocked" class="text-xs text-warning-700">{{ row.blocked }}</p>
                </td>
                <td class="px-3 py-2 text-right tabular-nums" :class="deltaClass(row.delta_taxable)">{{ money(row.delta_taxable, row.currency) }}</td>
                <td class="px-3 py-2 text-right tabular-nums" :class="deltaClass(row.delta_non_taxable)">{{ money(row.delta_non_taxable, row.currency) }}</td>
              </tr>
            </tbody>
            <tfoot v-if="result.totals" class="bg-neutral-50 font-semibold">
              <tr>
                <td></td>
                <td class="px-3 py-2">{{ t("statutory.bulk.selection", { count: selected.length }) }}</td>
                <td class="px-3 py-2 text-right tabular-nums">{{ money(selectedTotal("delta_taxable"), result.currency) }}</td>
                <td class="px-3 py-2 text-right tabular-nums">{{ money(selectedTotal("delta_non_taxable"), result.currency) }}</td>
              </tr>
            </tfoot>
          </table>
        </div>
        <p class="mt-2 text-xs text-neutral-500">{{ result.rule_note }}</p>

        <form class="mt-4 flex flex-col gap-4 border-t border-neutral-100 pt-4 sm:flex-row sm:items-end" @submit.prevent="confirming = true">
          <label class="flex-1 text-sm">
            <span class="mb-1 block font-medium text-neutral-800">{{ t("statutory.retro.reason") }}</span>
            <input v-model="form.reason" type="text" maxlength="500" class="input-base w-full" />
          </label>
          <button type="submit" class="btn-primary" :disabled="busy || !selected.length">
            {{ t("statutory.bulk.apply", { count: selected.length }) }}
          </button>
        </form>
      </template>
    </div>

    <ConfirmDialog
      v-model="confirming"
      :title="t('statutory.common.confirm')"
      :message="t('statutory.bulk.confirm', { count: selected.length, source: result?.source_period ?? '', period: result?.target_period ?? '' })"
      :confirm-text="t('statutory.common.confirm')"
      :cancel-text="t('statutory.common.cancel')"
      :busy="busy"
      @confirm="apply"
    />
  </section>
</template>

<script setup>
import { computed, reactive, ref, watch } from "vue";
import ConfirmDialog from "../../../components/common/ConfirmDialog.vue";
import { useI18n } from "../../../i18n/index.js";
import { parseApiError } from "../../../utils/apiErrors.js";
import { retroAdjustmentApi } from "../services/statutory.api.service.js";

/** Rappel collectif : écarts de toute la société (ou d'un département), puis application aux salariés cochés. */
const props = defineProps({
  departments: { type: Array, default: () => [] },
  sourcePeriod: { type: String, required: true },
  targetPeriod: { type: String, required: true },
});
const emit = defineEmits(["applied"]);
const { t } = useI18n();

const form = reactive({ source_period: props.sourcePeriod, target_period: props.targetPeriod, department: "", reason: "" });
const result = ref(null);
const selected = ref([]);
const outcome = ref(null);
const busy = ref(false);
const error = ref("");
const confirming = ref(false);

const selectable = computed(() => (result.value?.employees ?? []).filter((r) => !r.blocked).map((r) => r.employee_id));
const allSelected = computed({
  get: () => selectable.value.length > 0 && selected.value.length === selectable.value.length,
  set: (on) => (selected.value = on ? [...selectable.value] : []),
});

// Un aperçu ne vaut que pour les périodes et le département demandés.
watch(
  () => [form.source_period, form.target_period, form.department],
  () => {
    result.value = null;
    selected.value = [];
  },
);

function money(value, currency) {
  const n = Number(value || 0).toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return currency ? `${n} ${currency}` : n;
}

function deltaClass(value) {
  if (!value) return "text-neutral-500";
  return value < 0 ? "text-error-700" : "text-success-700";
}

function selectedTotal(key) {
  const ids = new Set(selected.value);
  return result.value.employees.filter((r) => ids.has(r.employee_id)).reduce((sum, r) => sum + r[key], 0);
}

async function preview() {
  busy.value = true;
  error.value = "";
  outcome.value = null;
  result.value = null;
  try {
    result.value = await retroAdjustmentApi.bulkPreview({
      source_period: form.source_period,
      target_period: form.target_period,
      department: form.department || null,
    });
    selected.value = [...selectable.value];
  } catch (e) {
    error.value = parseApiError(e);
  } finally {
    busy.value = false;
  }
}

async function apply() {
  busy.value = true;
  error.value = "";
  const period = result.value.target_period;
  try {
    const data = await retroAdjustmentApi.bulkApply({
      source_period: result.value.source_period,
      target_period: period,
      employee_ids: selected.value,
      reason: form.reason.trim() || null,
    });
    outcome.value = { ...data, period };
    result.value = null;
    selected.value = [];
    form.reason = "";
    emit("applied");
  } catch (e) {
    error.value = parseApiError(e);
  } finally {
    busy.value = false;
    confirming.value = false;
  }
}
</script>
