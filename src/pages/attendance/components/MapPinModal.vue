<template>
  <Modal
    :model-value="modelValue"
    :title="t('admin.attendance.devices.map.title', { pin })"
    size="md"
    @update:model-value="!busy && $emit('update:modelValue', $event)"
  >
    <form id="map-pin-form" class="space-y-4" @submit.prevent="submit">
      <p class="text-sm text-neutral-600">{{ t("admin.attendance.devices.map.intro", { pin }) }}</p>

      <div
        v-if="error"
        class="rounded-md border border-error-200 bg-error-50 px-3 py-2.5 text-sm text-error-700"
        role="alert"
      >
        {{ error }}
      </div>

      <div>
        <label for="map-search" class="label-base">{{ t("admin.attendance.devices.map.employee") }}</label>
        <input
          id="map-search"
          v-model="query"
          type="search"
          class="input-base mb-2"
          :placeholder="t('admin.attendance.devices.map.searchPlaceholder')"
          :aria-label="t('admin.attendance.devices.map.searchPlaceholder')"
        />
        <select
          id="map-employee"
          v-model="employeeId"
          class="input-base"
          size="6"
          required
          :aria-label="t('admin.attendance.devices.map.employee')"
        >
          <option v-for="e in filtered" :key="e.id" :value="e.id">
            {{ e.label }}
          </option>
        </select>
        <p v-if="loading" class="mt-1 text-xs text-neutral-500">{{ t("common.loading") }}</p>
        <p v-else-if="!filtered.length" class="mt-1 text-xs text-neutral-500">{{ t("admin.attendance.devices.map.noResult") }}</p>
      </div>
    </form>

    <template #footer>
      <div class="flex shrink-0 flex-wrap justify-end gap-2 border-t border-neutral-200 bg-neutral-50 px-5 py-3 max-sm:[&>*]:flex-1">
        <button type="button" class="btn-outline" :disabled="busy" @click="$emit('update:modelValue', false)">
          {{ t("common.cancel") }}
        </button>
        <button type="submit" form="map-pin-form" class="btn-primary" :disabled="busy || !employeeId">
          {{ busy ? t("common.saving") : t("admin.attendance.devices.map.submit") }}
        </button>
      </div>
    </template>
  </Modal>
</template>

<script setup>
import { computed, ref, watch } from "vue";
import Modal from "../../../components/common/Modal.vue";
import { useI18n } from "../../../i18n/index.js";
import { employeesApiService } from "../../employees/services/employees.api.service.js";
import { apiErrorMessage, attendanceDevicesApiService } from "../services/attendanceDevices.api.service.js";

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  pin: { type: String, default: "" },
});
const emit = defineEmits(["update:modelValue", "mapped"]);

const { t } = useI18n();
const employees = ref([]);
const loading = ref(false);
const query = ref("");
const employeeId = ref(null);
const busy = ref(false);
const error = ref("");

const filtered = computed(() => {
  const q = query.value.trim().toLowerCase();
  return employees.value
    .map((e) => ({
      id: e.id,
      label: [`${e.first_name ?? ""} ${e.last_name ?? ""}`.trim(), e.matricule, e.device_pin ? `badge ${e.device_pin}` : null]
        .filter(Boolean)
        .join(" · "),
    }))
    .filter((e) => !q || e.label.toLowerCase().includes(q));
});

watch(
  () => props.modelValue,
  async (open) => {
    if (!open) return;
    query.value = "";
    employeeId.value = null;
    error.value = "";
    if (employees.value.length) return;
    loading.value = true;
    try {
      employees.value = await employeesApiService.fetchAll();
    } catch (err) {
      error.value = apiErrorMessage(err, t("admin.attendance.devices.map.loadError"));
    } finally {
      loading.value = false;
    }
  },
);

async function submit() {
  if (!employeeId.value) return;
  busy.value = true;
  error.value = "";
  try {
    const result = await attendanceDevicesApiService.mapPin(props.pin, employeeId.value);
    emit("mapped", result);
    emit("update:modelValue", false);
  } catch (err) {
    error.value = apiErrorMessage(err, t("admin.attendance.devices.map.error"));
  } finally {
    busy.value = false;
  }
}
</script>
