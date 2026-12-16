<template>
  <Modal
    :model-value="modelValue"
    :title="device ? t('admin.attendance.devices.modalEdit') : t('admin.attendance.devices.modalAdd')"
    size="lg"
    @update:model-value="!saving && $emit('update:modelValue', $event)"
  >
    <form id="device-form" class="space-y-4" @submit.prevent="submit">
      <div
        v-if="error"
        class="rounded-md border border-error-200 bg-error-50 px-3 py-2.5 text-sm text-error-700"
        role="alert"
      >
        {{ error }}
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <div>
          <label for="device-name" class="label-base">{{ t("admin.attendance.devices.col.name") }}</label>
          <input
            id="device-name"
            v-model.trim="form.name"
            type="text"
            class="input-base"
            required
            maxlength="120"
            :placeholder="t('admin.attendance.devices.namePlaceholder')"
          />
        </div>
        <div>
          <label for="device-serial" class="label-base">{{ t("admin.attendance.devices.col.serial") }}</label>
          <input
            id="device-serial"
            v-model.trim="form.serial_number"
            type="text"
            class="input-base font-mono uppercase"
            required
            maxlength="64"
            pattern="[A-Za-z0-9_\-]+"
            placeholder="CKJF201960001"
          />
          <p class="mt-1 text-xs text-neutral-500">{{ t("admin.attendance.devices.serialHint") }}</p>
        </div>
        <div>
          <label for="device-model" class="label-base">
            {{ t("admin.attendance.devices.col.model") }}
            <span class="font-normal text-neutral-400">({{ t("common.optional") }})</span>
          </label>
          <input
            id="device-model"
            v-model.trim="form.model"
            type="text"
            class="input-base"
            maxlength="80"
            placeholder="SpeedFace-V5L, K40, MB360…"
          />
        </div>
        <div>
          <label for="device-site" class="label-base">
            {{ t("admin.attendance.devices.col.site") }}
            <span class="font-normal text-neutral-400">({{ t("common.optional") }})</span>
          </label>
          <select id="device-site" v-model="form.site_id" class="input-base">
            <option :value="null">—</option>
            <option v-for="site in sites" :key="site.id" :value="site.id">{{ site.name }}</option>
          </select>
        </div>
        <div>
          <label for="device-tz" class="label-base">{{ t("admin.attendance.devices.col.timezone") }}</label>
          <select id="device-tz" v-model="form.timezone" class="input-base">
            <option value="">{{ t("admin.attendance.devices.timezoneDefault") }}</option>
            <option v-for="tz in DEVICE_TIMEZONES" :key="tz" :value="tz">{{ tz }}</option>
          </select>
          <p class="mt-1 text-xs text-neutral-500">{{ t("admin.attendance.devices.timezoneHint") }}</p>
        </div>
        <div>
          <label for="device-ips" class="label-base">
            {{ t("admin.attendance.devices.allowedIps") }}
            <span class="font-normal text-neutral-400">({{ t("common.optional") }})</span>
          </label>
          <input
            id="device-ips"
            v-model.trim="form.allowed_ips"
            type="text"
            class="input-base font-mono"
            maxlength="255"
            placeholder="41.243.10.5, 41.243.10.6"
          />
          <p class="mt-1 text-xs text-neutral-500">{{ t("admin.attendance.devices.allowedIpsHint") }}</p>
        </div>
      </div>

      <label class="flex cursor-pointer items-center gap-3 text-sm text-neutral-700">
        <input
          v-model="form.is_active"
          type="checkbox"
          class="h-4 w-4 rounded border-neutral-300 text-primary-600 focus:ring-primary-500"
        />
        {{ t("admin.attendance.devices.activeLabel") }}
      </label>
    </form>

    <template #footer>
      <div class="flex shrink-0 flex-wrap justify-end gap-2 border-t border-neutral-200 bg-neutral-50 px-5 py-3 max-sm:[&>*]:flex-1">
        <button type="button" class="btn-outline" :disabled="saving" @click="$emit('update:modelValue', false)">
          {{ t("common.cancel") }}
        </button>
        <button type="submit" form="device-form" class="btn-primary" :disabled="saving">
          {{ saving ? t("common.saving") : device ? t("common.update") : t("common.create") }}
        </button>
      </div>
    </template>
  </Modal>
</template>

<script setup>
import { reactive, ref, watch } from "vue";
import Modal from "../../../components/common/Modal.vue";
import { useI18n } from "../../../i18n/index.js";
import {
  DEVICE_TIMEZONES,
  apiErrorMessage,
  attendanceDevicesApiService,
} from "../services/attendanceDevices.api.service.js";

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  /** Pointeuse modifiée ; null pour une création. */
  device: { type: Object, default: null },
  sites: { type: Array, default: () => [] },
});
const emit = defineEmits(["update:modelValue", "saved"]);

const { t } = useI18n();
const saving = ref(false);
const error = ref("");
const form = reactive({
  name: "",
  serial_number: "",
  model: "",
  site_id: null,
  timezone: "",
  allowed_ips: "",
  is_active: true,
});

watch(
  () => props.modelValue,
  (open) => {
    if (!open) return;
    error.value = "";
    const d = props.device;
    Object.assign(form, {
      name: d?.name ?? "",
      serial_number: d?.serial_number ?? "",
      model: d?.model ?? "",
      site_id: d?.site_id ?? null,
      timezone: d?.timezone ?? "",
      allowed_ips: d?.allowed_ips ?? "",
      is_active: d ? !!d.is_active : true,
    });
  },
);

async function submit() {
  saving.value = true;
  error.value = "";
  const payload = {
    ...form,
    model: form.model || null,
    timezone: form.timezone || null,
    allowed_ips: form.allowed_ips || null,
  };
  try {
    const saved = props.device
      ? await attendanceDevicesApiService.update(props.device.id, payload)
      : await attendanceDevicesApiService.create(payload);
    emit("saved", saved);
    emit("update:modelValue", false);
  } catch (err) {
    error.value = apiErrorMessage(err, t("admin.attendance.devices.saveError"));
  } finally {
    saving.value = false;
  }
}
</script>
