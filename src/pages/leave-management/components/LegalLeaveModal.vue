<template>
  <Modal :model-value="open" :title="t('admin.leave.legal.title')" size="xl" hide-footer @update:model-value="$emit('update:open', $event)">
    <div v-if="open" class="space-y-4 text-sm">
      <p class="text-neutral-600">{{ t("admin.leave.legal.intro") }}</p>
      <label class="inline-flex items-center gap-2">
        <span class="font-medium text-neutral-800">{{ t("admin.leave.legal.year") }}</span>
        <input v-model.number="year" type="number" min="2000" max="2100" class="input-base w-28" @change="load" />
      </label>

      <div v-if="error" class="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-red-700" role="alert">{{ error }}</div>
      <div v-if="result" class="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-emerald-800" role="status">
        <template v-if="result.created_types">{{ t("admin.leave.legal.done", { raised: result.raised, types: result.created_types.length }) }}</template>
        <template v-if="result.credited">{{ t("admin.leave.legal.credited", { count: result.credited }) }}</template>
      </div>
      <p v-if="loading" class="text-neutral-500">{{ t("admin.leave.legal.loading") }}</p>

      <template v-if="preview && !loading">
        <p v-if="preview.description" class="rounded-lg bg-neutral-50 px-4 py-3 text-xs text-neutral-600">{{ preview.description }}</p>
        <fieldset class="rounded-lg border border-neutral-200 px-4 py-3">
          <legend class="px-1 font-medium text-neutral-800">{{ t("admin.leave.legal.mode.label") }}</legend>
          <label v-for="m in ['monthly', 'annual']" :key="m" class="flex items-start gap-2 py-1">
            <input type="radio" name="legal-accrual-mode" :value="m" :checked="preview.mode === m" :disabled="busy" class="mt-0.5" @change="changeMode(m)" />
            <span>
              <span class="font-medium text-neutral-800">{{ t(`admin.leave.legal.mode.${m}`) }}</span>
              <span class="block text-xs text-neutral-500">{{ t(`admin.leave.legal.mode.${m}Help`) }}</span>
            </span>
          </label>
        </fieldset>
        <p v-if="preview.missing_types.length" class="text-neutral-700">
          {{ t("admin.leave.legal.missingTypes") }} <strong>{{ preview.missing_types.map((m) => m.name).join(", ") }}</strong>
        </p>
        <div class="max-h-96 overflow-auto rounded-lg border border-neutral-200">
          <table class="min-w-full divide-y divide-neutral-200">
            <thead class="sticky top-0 bg-neutral-50 text-left text-xs font-semibold text-neutral-500">
              <tr>
                <th class="px-3 py-2">{{ t("admin.leave.legal.col.employee") }}</th>
                <th class="px-3 py-2 text-right">{{ t("admin.leave.legal.col.months") }}</th>
                <th class="px-3 py-2 text-right">{{ t("admin.leave.legal.col.seniority") }}</th>
                <th class="px-3 py-2 text-right">{{ t("admin.leave.legal.col.legal") }}</th>
                <th v-if="monthly" class="px-3 py-2 text-right">{{ t("admin.leave.legal.col.accrued") }}</th>
                <th class="px-3 py-2 text-right">{{ t("admin.leave.legal.col.current") }}</th>
                <th class="px-3 py-2">{{ t("admin.leave.legal.col.action") }}</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-neutral-100">
              <tr v-for="row in preview.rows" :key="row.employee_id">
                <td class="px-3 py-2">
                  {{ row.name }} <span class="text-xs text-neutral-400">{{ row.matricule }}</span>
                  <span v-if="row.minor" class="ml-1 rounded bg-sky-50 px-1.5 text-xs text-sky-700">{{ t("admin.leave.legal.minor") }}</span>
                </td>
                <td class="px-3 py-2 text-right">{{ row.months }} × {{ row.rate }}</td>
                <td class="px-3 py-2 text-right">{{ row.seniority_days ? `+${row.seniority_days}` : "—" }}</td>
                <td class="px-3 py-2 text-right font-semibold">{{ row.days }}</td>
                <td v-if="monthly" class="px-3 py-2 text-right">{{ row.accrued }}</td>
                <td class="px-3 py-2 text-right">{{ row.current ?? "—" }}</td>
                <td class="px-3 py-2">
                  <span :class="STATUS_CLASS[row.status]" class="rounded px-2 py-0.5 text-xs font-medium">{{ t(`admin.leave.legal.status.${row.status}`) }}</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="flex items-center justify-end gap-3">
          <button type="button" class="btn-outline" :disabled="busy" @click="$emit('update:open', false)">{{ t("admin.leave.legal.close") }}</button>
          <button
            type="button"
            class="btn-primary"
            :disabled="busy || (!monthly && !preview.to_raise && !preview.missing_types.length)"
            @click="apply"
          >
            {{ monthly ? t("admin.leave.legal.accrueNow") : t("admin.leave.legal.apply", { count: preview.to_raise }) }}
          </button>
        </div>
      </template>
    </div>
  </Modal>
</template>

<script setup>
import { computed, ref, watch } from "vue";
import Modal from "../../../components/common/Modal.vue";
import { useI18n } from "../../../i18n/index.js";
import { parseApiError } from "../../../utils/apiErrors.js";
import { leaveBalancesApiService } from "../../leave/services/leaveBalances.api.service.js";

/** Droit légal à congé de l'année, calculé selon les règles du pays (3.2). */
const props = defineProps({ open: { type: Boolean, default: false } });
const emit = defineEmits(["update:open", "applied"]);
const { t } = useI18n();

const STATUS_CLASS = {
  raise: "bg-amber-50 text-amber-800",
  ok: "bg-emerald-50 text-emerald-800",
  above: "bg-neutral-100 text-neutral-600",
  monthly: "bg-sky-50 text-sky-800",
};

const year = ref(new Date().getFullYear());
const preview = ref(null);
const result = ref(null);
const loading = ref(false);
const busy = ref(false);
const error = ref("");

const monthly = computed(() => preview.value?.mode === "monthly");

async function changeMode(mode) {
  busy.value = true;
  error.value = "";
  try {
    const data = await leaveBalancesApiService.legalMode(mode, year.value);
    preview.value = data.preview;
    result.value = data.credited ? { credited: data.credited } : null;
    emit("applied");
  } catch (e) {
    error.value = parseApiError(e);
  } finally {
    busy.value = false;
  }
}

async function load() {
  loading.value = true;
  error.value = "";
  result.value = null;
  try {
    preview.value = await leaveBalancesApiService.legalPreview(year.value);
  } catch (e) {
    preview.value = null;
    error.value = parseApiError(e);
  } finally {
    loading.value = false;
  }
}

async function apply() {
  busy.value = true;
  error.value = "";
  try {
    const data = await leaveBalancesApiService.legalApply(year.value);
    result.value = data;
    preview.value = data.preview;
    emit("applied");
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
