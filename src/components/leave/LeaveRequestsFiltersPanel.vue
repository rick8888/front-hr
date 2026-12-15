<template>
  <CollapsibleFilters class="mb-4">
  <section class="panel px-4 py-3" :aria-label="t('admin.leave.filters')">
    <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <div>
        <label for="lr-filter-employee" class="label-base">{{
          t("admin.leave.filterEmployee")
        }}</label>
        <select
          id="lr-filter-employee"
          :value="modelValue.employeeCode"
          class="input-base"
          @change="patch('employeeCode', $event.target.value)"
        >
          <option value="">{{ t("admin.leave.allEmployees") }}</option>
          <option
            v-for="opt in employeeOptions"
            :key="opt.code"
            :value="opt.code"
          >
            {{ opt.name }} ({{ opt.code }})
          </option>
        </select>
      </div>
      <div>
        <label for="lr-filter-date" class="label-base">{{
          t("admin.leave.filterDate")
        }}</label>
        <input
          id="lr-filter-date"
          :value="modelValue.date"
          type="date"
          class="input-base"
          @input="patch('date', $event.target.value)"
        />
      </div>
      <div>
        <label for="lr-filter-type" class="label-base">{{
          t("admin.leave.filterType")
        }}</label>
        <select
          id="lr-filter-type"
          :value="modelValue.leaveType"
          class="input-base"
          @change="patch('leaveType', $event.target.value)"
        >
          <option value="">{{ t("common.selectOption") }}</option>
          <option v-for="opt in leaveTypeOptions" :key="opt" :value="opt">
            {{ opt }}
          </option>
        </select>
      </div>
      <div>
        <label for="lr-filter-status" class="label-base">{{
          t("admin.leave.filterStatus")
        }}</label>
        <select
          id="lr-filter-status"
          :value="modelValue.status"
          class="input-base"
          @change="patch('status', $event.target.value)"
        >
          <option value="">{{ t("common.selectOption") }}</option>
          <option v-for="s in statusOptions" :key="s.value" :value="s.value">
            {{ s.label }}
          </option>
        </select>
      </div>
    </div>
  </section>
  </CollapsibleFilters>
</template>

<script setup>
import CollapsibleFilters from "../common/CollapsibleFilters.vue";
import { useI18n } from "../../i18n/index.js";

const { t } = useI18n();

const props = defineProps({
  modelValue: {
    type: Object,
    required: true,
  },
  employeeOptions: { type: Array, default: () => [] },
  leaveTypeOptions: { type: Array, default: () => [] },
  statusOptions: { type: Array, default: () => [] },
});

const emit = defineEmits(["update:modelValue"]);

function patch(key, value) {
  emit("update:modelValue", { ...props.modelValue, [key]: value });
}
</script>
