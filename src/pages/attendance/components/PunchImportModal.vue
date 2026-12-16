<template>
  <Modal
    :model-value="modelValue"
    :title="t('admin.attendance.devices.import.title')"
    size="lg"
    @update:model-value="!busy && $emit('update:modelValue', $event)"
  >
    <form v-if="!result" id="punch-import-form" class="space-y-4" @submit.prevent="submit">
      <p class="text-sm text-neutral-600">{{ t("admin.attendance.devices.import.intro") }}</p>

      <div
        v-if="error"
        class="rounded-md border border-error-200 bg-error-50 px-3 py-2.5 text-sm text-error-700"
        role="alert"
      >
        {{ error }}
      </div>

      <div>
        <label for="punch-file" class="label-base">{{ t("admin.attendance.devices.import.file") }}</label>
        <input
          id="punch-file"
          type="file"
          accept=".dat,.txt,.csv,.tsv"
          required
          class="block w-full text-sm text-neutral-700 file:mr-3 file:rounded-md file:border file:border-neutral-300 file:bg-surface file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-neutral-700 hover:file:bg-neutral-50"
          @change="file = $event.target.files?.[0] ?? null"
        />
        <p class="mt-1 text-xs text-neutral-500">{{ t("admin.attendance.devices.import.fileHint") }}</p>
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <div>
          <label for="punch-device" class="label-base">
            {{ t("admin.attendance.devices.import.device") }}
            <span class="font-normal text-neutral-400">({{ t("common.optional") }})</span>
          </label>
          <select id="punch-device" v-model="deviceId" class="input-base">
            <option :value="null">—</option>
            <option v-for="d in devices" :key="d.id" :value="d.id">{{ d.name }} · {{ d.serial_number }}</option>
          </select>
        </div>
        <div>
          <label for="punch-tz" class="label-base">{{ t("admin.attendance.devices.col.timezone") }}</label>
          <select id="punch-tz" v-model="timezone" class="input-base">
            <option value="">{{ t("admin.attendance.devices.import.timezoneAuto") }}</option>
            <option v-for="tz in DEVICE_TIMEZONES" :key="tz" :value="tz">{{ tz }}</option>
          </select>
        </div>
      </div>
    </form>

    <div v-else class="space-y-4">
      <dl class="grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-3">
        <div v-for="item in resultItems" :key="item.key">
          <dt class="text-xs text-neutral-500">{{ item.label }}</dt>
          <dd class="font-semibold tabular-nums" :class="item.valueClass">{{ item.value }}</dd>
        </div>
      </dl>

      <p v-if="result.unmatched" class="rounded-md border border-warning-200 bg-warning-50 px-3 py-2.5 text-sm text-warning-800">
        {{ t("admin.attendance.devices.import.unmatchedHint", { count: result.unmatched }) }}
      </p>

      <div v-if="result.errors?.length">
        <p class="mb-1.5 text-sm font-medium text-neutral-800">{{ t("admin.attendance.devices.import.errors") }}</p>
        <ul class="max-h-40 space-y-1 overflow-y-auto rounded-md border border-neutral-200 p-2 text-xs text-neutral-600">
          <li v-for="(e, i) in result.errors" :key="i">
            <span class="tabular-nums text-neutral-400">{{ t("admin.attendance.devices.import.line", { line: e.line }) }}</span>
            {{ e.message }}
          </li>
        </ul>
      </div>
    </div>

    <template #footer>
      <div class="flex shrink-0 flex-wrap justify-end gap-2 border-t border-neutral-200 bg-neutral-50 px-5 py-3 max-sm:[&>*]:flex-1">
        <template v-if="!result">
          <button type="button" class="btn-outline" :disabled="busy" @click="$emit('update:modelValue', false)">
            {{ t("common.cancel") }}
          </button>
          <button type="submit" form="punch-import-form" class="btn-primary" :disabled="busy || !file">
            <Upload class="h-4 w-4" aria-hidden="true" />
            {{ busy ? t("admin.attendance.devices.import.running") : t("admin.attendance.devices.import.submit") }}
          </button>
        </template>
        <button v-else type="button" class="btn-primary" @click="$emit('update:modelValue', false)">
          {{ t("common.close") }}
        </button>
      </div>
    </template>
  </Modal>
</template>

<script setup>
import { computed, ref, watch } from "vue";
import { Upload } from "lucide-vue-next";
import Modal from "../../../components/common/Modal.vue";
import { useI18n } from "../../../i18n/index.js";
import {
  DEVICE_TIMEZONES,
  apiErrorMessage,
  attendanceDevicesApiService,
} from "../services/attendanceDevices.api.service.js";

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  devices: { type: Array, default: () => [] },
});
const emit = defineEmits(["update:modelValue", "imported"]);

const { t } = useI18n();
const file = ref(null);
const deviceId = ref(null);
const timezone = ref("");
const busy = ref(false);
const error = ref("");
const result = ref(null);

watch(
  () => props.modelValue,
  (open) => {
    if (!open) return;
    file.value = null;
    deviceId.value = null;
    timezone.value = "";
    error.value = "";
    result.value = null;
  },
);

const resultItems = computed(() => {
  const r = result.value || {};
  return [
    { key: "lines", label: t("admin.attendance.devices.import.lines"), value: r.lines ?? 0 },
    { key: "created", label: t("admin.attendance.devices.import.created"), value: r.created ?? 0 },
    { key: "duplicates", label: t("admin.attendance.devices.import.duplicates"), value: r.duplicates ?? 0 },
    { key: "applied", label: t("admin.attendance.devices.status.applied"), value: r.applied ?? 0, valueClass: "text-success-700" },
    { key: "unmatched", label: t("admin.attendance.devices.status.unmatched"), value: r.unmatched ?? 0, valueClass: r.unmatched ? "text-warning-700" : "" },
    { key: "rejected", label: t("admin.attendance.devices.status.rejected"), value: (r.rejected ?? 0) + (r.invalid ?? 0), valueClass: r.rejected || r.invalid ? "text-error-700" : "" },
  ];
});

async function submit() {
  if (!file.value) return;
  busy.value = true;
  error.value = "";
  try {
    result.value = await attendanceDevicesApiService.importFile({
      file: file.value,
      deviceId: deviceId.value,
      timezone: timezone.value,
    });
    emit("imported", result.value);
  } catch (err) {
    error.value = apiErrorMessage(err, t("admin.attendance.devices.import.error"));
  } finally {
    busy.value = false;
  }
}
</script>
