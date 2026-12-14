<template>
  <div class="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm">
    <div class="mb-4 flex items-start justify-between gap-4">
      <div>
        <h3 class="text-base font-semibold text-neutral-900">{{ t("statutory.dependents.title") }}</h3>
        <p class="mt-1 text-xs text-neutral-500">{{ t("statutory.dependents.subtitle") }}</p>
        <p class="mt-1 text-sm font-medium text-secondary-700">{{ t("statutory.dependents.count", { n: activeCount }) }}</p>
      </div>
      <button v-if="canEdit" type="button" class="btn-secondary" @click="openForm()">+ {{ t("statutory.dependents.add") }}</button>
    </div>

    <p v-if="error" class="mb-3 text-sm text-error-600">{{ error }}</p>
    <p v-if="loading" class="text-sm text-neutral-500">{{ t("statutory.common.loading") }}</p>
    <p v-else-if="!dependents.length" class="text-sm text-neutral-500">{{ t("statutory.common.empty") }}</p>
    <table v-else class="min-w-full text-sm">
      <thead class="text-left text-xs uppercase text-neutral-500">
        <tr>
          <th class="py-2 pr-4">{{ t("statutory.dependents.firstName") }}</th>
          <th class="py-2 pr-4">{{ t("statutory.dependents.relationship") }}</th>
          <th class="py-2 pr-4">{{ t("statutory.dependents.birthDate") }}</th>
          <th class="py-2 pr-4">{{ t("statutory.dependents.taxDependent") }}</th>
          <th class="py-2 pr-4">{{ t("statutory.dependents.endsAt") }}</th>
          <th class="py-2"></th>
        </tr>
      </thead>
      <tbody class="divide-y divide-neutral-100">
        <tr v-for="d in dependents" :key="d.id">
          <td class="py-2 pr-4 text-neutral-900">{{ fullName(d) }}</td>
          <td class="py-2 pr-4">{{ t(`statutory.dependents.relationship.${d.relationship}`) }}</td>
          <td class="py-2 pr-4">{{ d.date_of_birth || "—" }}</td>
          <td class="py-2 pr-4">{{ d.is_tax_dependent ? "✓" : "—" }}</td>
          <td class="py-2 pr-4">{{ d.ends_at || "—" }}</td>
          <td class="space-x-3 whitespace-nowrap py-2 text-right">
            <template v-if="canEdit">
              <button type="button" class="text-secondary-600 hover:underline" @click="openForm(d)">✎</button>
              <button type="button" class="text-error-600 hover:underline" @click="askDelete(d)">{{ t("statutory.common.delete") }}</button>
            </template>
          </td>
        </tr>
      </tbody>
    </table>

    <Modal v-model="formOpen" :title="t('statutory.dependents.title')" hide-footer>
      <form class="grid grid-cols-1 gap-4 sm:grid-cols-2" @submit.prevent="save">
        <label class="text-sm">
          <span class="mb-1 block font-medium text-neutral-800">{{ t("statutory.dependents.relationship") }}</span>
          <select v-model="form.relationship" class="input-base w-full">
            <option v-for="r in RELATIONSHIPS" :key="r" :value="r">{{ t(`statutory.dependents.relationship.${r}`) }}</option>
          </select>
        </label>
        <label class="text-sm">
          <span class="mb-1 block font-medium text-neutral-800">{{ t("statutory.dependents.birthDate") }}</span>
          <input v-model="form.date_of_birth" type="date" class="input-base w-full" />
        </label>
        <label class="text-sm">
          <span class="mb-1 block font-medium text-neutral-800">{{ t("statutory.dependents.firstName") }}</span>
          <input v-model="form.first_name" required maxlength="120" class="input-base w-full" />
        </label>
        <label class="text-sm">
          <span class="mb-1 block font-medium text-neutral-800">{{ t("statutory.dependents.lastName") }}</span>
          <input v-model="form.last_name" maxlength="120" class="input-base w-full" />
        </label>
        <label class="text-sm">
          <span class="mb-1 block font-medium text-neutral-800">{{ t("statutory.dependents.startsAt") }}</span>
          <input v-model="form.starts_at" type="date" class="input-base w-full" />
        </label>
        <label class="text-sm">
          <span class="mb-1 block font-medium text-neutral-800">{{ t("statutory.dependents.endsAt") }}</span>
          <input v-model="form.ends_at" type="date" class="input-base w-full" />
        </label>
        <label class="inline-flex items-center gap-2 text-sm text-neutral-800 sm:col-span-2">
          <input v-model="form.is_tax_dependent" type="checkbox" class="rounded border-neutral-300" />
          {{ t("statutory.dependents.taxDependent") }}
        </label>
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
      :confirm-text="t('statutory.common.delete')"
      :cancel-text="t('statutory.common.cancel')"
      variant="danger"
      :busy="confirm.busy"
      @confirm="runDelete"
    />
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from "vue";
import Modal from "../common/Modal.vue";
import ConfirmDialog from "../common/ConfirmDialog.vue";
import { useI18n } from "../../i18n/index.js";
import { dependentApi } from "../../pages/payroll/services/statutory.api.service.js";
import { parseApiError } from "../../utils/apiErrors.js";

const props = defineProps({
  employeeId: { type: [Number, String], required: true },
  canEdit: { type: Boolean, default: false },
});

const { t } = useI18n();
const RELATIONSHIPS = ["child", "spouse", "other"];

const dependents = ref([]);
const loading = ref(false);
const error = ref("");
const formOpen = ref(false);
const saving = ref(false);
const formError = ref("");
const editingId = ref(null);
const form = reactive(emptyForm());
const confirm = reactive({ open: false, message: "", busy: false, target: null });

function emptyForm() {
  return { relationship: "child", first_name: "", last_name: "", date_of_birth: "", starts_at: "", ends_at: "", is_tax_dependent: true };
}

function fullName(d) {
  return [d.first_name, d.last_name].filter(Boolean).join(" ");
}

const activeCount = computed(() => {
  const today = new Date().toISOString().slice(0, 10);
  return dependents.value.filter(
    (d) => d.is_tax_dependent && (!d.starts_at || d.starts_at <= today) && (!d.ends_at || d.ends_at >= today)
  ).length;
});

async function load() {
  if (!props.employeeId) return;
  loading.value = true;
  error.value = "";
  try {
    dependents.value = await dependentApi.list(props.employeeId);
  } catch (e) {
    error.value = parseApiError(e);
  } finally {
    loading.value = false;
  }
}

function openForm(dependent = null) {
  editingId.value = dependent?.id ?? null;
  Object.assign(form, emptyForm(), dependent
    ? {
        relationship: dependent.relationship,
        first_name: dependent.first_name ?? "",
        last_name: dependent.last_name ?? "",
        date_of_birth: dependent.date_of_birth ?? "",
        starts_at: dependent.starts_at ?? "",
        ends_at: dependent.ends_at ?? "",
        is_tax_dependent: !!dependent.is_tax_dependent,
      }
    : {});
  formError.value = "";
  formOpen.value = true;
}

async function save() {
  saving.value = true;
  formError.value = "";
  const payload = {
    ...form,
    last_name: form.last_name || null,
    date_of_birth: form.date_of_birth || null,
    starts_at: form.starts_at || null,
    ends_at: form.ends_at || null,
  };
  try {
    if (editingId.value) {
      await dependentApi.update(props.employeeId, editingId.value, payload);
    } else {
      await dependentApi.create(props.employeeId, payload);
    }
    formOpen.value = false;
    await load();
  } catch (e) {
    formError.value = parseApiError(e);
  } finally {
    saving.value = false;
  }
}

function askDelete(d) {
  Object.assign(confirm, { open: true, target: d, message: t("statutory.dependents.deleteConfirm", { name: fullName(d) }) });
}

async function runDelete() {
  confirm.busy = true;
  try {
    await dependentApi.remove(props.employeeId, confirm.target.id);
    await load();
  } catch (e) {
    error.value = parseApiError(e);
  } finally {
    confirm.busy = false;
    confirm.open = false;
  }
}

watch(() => props.employeeId, load);
onMounted(load);
</script>
