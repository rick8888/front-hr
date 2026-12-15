<template>
  <CollapsibleFilters class="mb-4">
  <section
    class="panel grid gap-3 px-4 py-3 sm:grid-cols-2 lg:grid-cols-[repeat(4,minmax(0,1fr))_auto] lg:items-end"
    :aria-label="t('common.filters')"
  >
      <FilterField id="expense-employee" :label="t('admin.leave.filterEmployee')">
        <template #default="{ id }">
          <select
            :id="id"
            :value="modelValue.employeeCode"
            :disabled="loading"
            :class="inputClass"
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
        </template>
      </FilterField>

      <FilterField id="expense-type" :label="t('admin.leave.expenses.filterType')">
        <template #default="{ id }">
          <select
            :id="id"
            :value="modelValue.type"
            :disabled="loading"
            :class="inputClass"
            @change="patch('type', $event.target.value)"
          >
            <option value="">{{ t("admin.leave.expenses.allTypes") }}</option>
            <option
              v-for="opt in typeOptions"
              :key="opt.value || opt"
              :value="opt.value || opt"
            >
              {{ opt.label || opt }}
            </option>
          </select>
        </template>
      </FilterField>

      <FilterField id="expense-status" :label="t('admin.leave.filterStatus')">
        <template #default="{ id }">
          <select
            :id="id"
            :value="modelValue.status"
            :disabled="loading"
            :class="inputClass"
            @change="patch('status', $event.target.value)"
          >
            <option value="">{{ t("admin.leave.allStatuses") }}</option>
            <option v-for="s in statusOptions" :key="s" :value="s">{{ s }}</option>
          </select>
        </template>
      </FilterField>

      <FilterField id="expense-date" :label="t('admin.leave.filterDate')">
        <template #default="{ id }">
          <input
            :id="id"
            :value="modelValue.date"
            type="date"
            :disabled="loading"
            :class="inputClass"
            @input="patch('date', $event.target.value)"
          />
        </template>
      </FilterField>

    <div class="flex flex-wrap items-center gap-2">
      <button type="button" class="btn-outline" :disabled="loading" @click="$emit('apply')">
        <span
          v-if="loading"
          class="h-3.5 w-3.5 animate-spin rounded-full border-2 border-neutral-300 border-t-primary-600"
          aria-hidden="true"
        />
        <ListFilter v-else class="h-4 w-4" aria-hidden="true" />
        {{ t("common.applyFilters") }}
      </button>
      <button type="button" class="btn-ghost" :disabled="loading" @click="$emit('reset')">
        <RotateCcw class="h-4 w-4" aria-hidden="true" />
        {{ t("common.reset") }}
      </button>
    </div>
  </section>
  </CollapsibleFilters>
</template>

<script setup>
import CollapsibleFilters from "../common/CollapsibleFilters.vue";
import { ListFilter, RotateCcw } from "lucide-vue-next";
import FilterField from "../common/FilterField.vue";
import { useI18n } from "../../i18n/index.js";

const { t } = useI18n();

const props = defineProps({
  modelValue: { type: Object, required: true },
  employeeOptions: { type: Array, default: () => [] },
  typeOptions: { type: Array, default: () => [] },
  statusOptions: { type: Array, default: () => [] },
  loading: { type: Boolean, default: false },
});

const emit = defineEmits(["update:modelValue", "apply", "reset"]);

const inputClass = "input-base";

function patch(key, value) {
  emit("update:modelValue", { ...props.modelValue, [key]: value });
}
</script>
