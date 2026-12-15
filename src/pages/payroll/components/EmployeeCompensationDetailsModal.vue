<template>
  <Teleport to="body">
    <div
      v-if="modelValue && profile"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      @click.self="close"
    >
      <div
        class="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-lg border border-neutral-200 bg-surface shadow-xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="comp-details-title"
      >
        <!-- En-tête -->
        <div class="flex shrink-0 items-center justify-between gap-3 border-b border-neutral-200 px-5 py-3.5">
          <h2 id="comp-details-title" class="truncate text-base font-semibold text-neutral-900">
            {{ t("admin.payroll.compensation.title") }}
          </h2>
          <button type="button" class="btn-icon" :aria-label="t('common.close')" @click="close">
            <X class="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div class="min-h-0 flex-1 overflow-y-auto">
          <!-- Identité + synthèse -->
          <div class="flex flex-col gap-4 border-b border-neutral-200 px-5 py-4 md:flex-row md:items-center md:justify-between">
            <div class="flex min-w-0 items-center gap-3">
              <EmployeeAvatar
                :name="profile.name"
                :avatar-url="profile.avatarUrl"
                size-class="h-10 w-10 text-sm font-semibold"
                fallback-class="bg-neutral-100 text-neutral-700"
              />
              <div class="min-w-0">
                <p class="truncate font-medium text-neutral-900">
                  {{ profile.name }}
                  <span class="ml-1.5 text-xs font-normal tabular-nums text-neutral-500">{{ profile.empCode }}</span>
                </p>
                <p class="truncate text-[13px] text-neutral-500">{{ profile.email }}</p>
              </div>
            </div>

            <dl class="grid grid-cols-3 gap-6 text-[13px]">
              <div>
                <dt class="text-xs text-neutral-500">{{ t("admin.payroll.compensation.total") }}</dt>
                <dd class="mt-0.5 text-base font-semibold tabular-nums text-neutral-900">{{ kpis.totalComponents }}</dd>
              </div>
              <div>
                <dt class="text-xs text-neutral-500">{{ t("admin.payroll.compensation.active") }}</dt>
                <dd class="mt-0.5 text-base font-semibold tabular-nums text-neutral-900">{{ kpis.activeComponents }}</dd>
              </div>
              <div>
                <dt class="text-xs text-neutral-500">{{ t("admin.payroll.compensation.base") }}</dt>
                <dd class="mt-1">
                  <span :class="kpis.baseConfigured ? 'badge-success' : 'badge-warning'">
                    <span class="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
                    {{
                      kpis.baseConfigured
                        ? t("admin.payroll.compensation.configured")
                        : t("admin.payroll.compensation.missing")
                    }}
                  </span>
                </dd>
              </div>
            </dl>
          </div>

          <!-- Composants -->
          <div class="overflow-x-auto">
            <table v-responsive-table-cards class="data-table">
              <thead>
                <tr>
                  <th>{{ t("admin.payroll.builder.component") }}</th>
                  <th>{{ t("common.type") }}</th>
                  <th class="num">{{ t("admin.payroll.builder.value") }}</th>
                  <th>{{ t("admin.payroll.compensation.effectivePeriod") }}</th>
                  <th>{{ t("common.status") }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="!lines.length">
                  <td colspan="5" class="!py-10 text-center text-sm text-neutral-500">
                    {{ t("admin.payroll.compensation.empty") }}
                  </td>
                </tr>
                <tr v-for="line in lines" :key="line.id || line.componentCode">
                  <td>
                    <div class="flex flex-wrap items-center gap-2">
                      <div>
                        <p class="font-medium text-neutral-900">{{ line.name || line.componentCode }}</p>
                        <p class="text-2xs uppercase tracking-wide text-neutral-500">{{ line.componentCode }}</p>
                      </div>
                      <span v-if="line.base || line.componentCode === 'BASE_SALARY'" class="badge-primary">
                        {{ t("admin.payroll.compensation.base") }}
                      </span>
                    </div>
                  </td>
                  <td>
                    <span :class="typeLabel(line) === 'DEDUCTION' ? 'badge-warning' : 'badge-neutral'">
                      {{ typeLabel(line) }}
                    </span>
                  </td>
                  <td class="num whitespace-nowrap font-medium">
                    {{ formatLineValue(line, profile.currency) }}
                  </td>
                  <td class="whitespace-nowrap text-neutral-600">{{ formatEffectivePeriod(line) }}</td>
                  <td>
                    <span :class="line.active !== false ? 'badge-success' : 'badge-neutral'">
                      <span class="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
                      {{ line.active !== false ? t("common.active") : t("common.inactive") }}
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Pied -->
        <div
          class="flex shrink-0 flex-col-reverse gap-2 border-t border-neutral-200 bg-neutral-50 px-5 py-3 sm:flex-row sm:items-center sm:justify-end"
        >
          <button type="button" class="btn-outline" @click="close">{{ t("common.close") }}</button>
          <button type="button" class="btn-primary" @click="$emit('add-component')">
            <Plus class="h-4 w-4" aria-hidden="true" />
            {{ t("admin.payroll.compensation.add") }}
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { Plus, X } from "lucide-vue-next";
import EmployeeAvatar from "../../../components/common/EmployeeAvatar.vue";
import { useI18n } from "../../../i18n/index.js";

const { t } = useI18n();

defineProps({
  modelValue: { type: Boolean, default: false },
  profile: { type: Object, default: null },
  lines: { type: Array, default: () => [] },
  kpis: {
    type: Object,
    default: () => ({
      totalComponents: 0,
      activeComponents: 0,
      baseConfigured: false,
    }),
  },
  formatLineValue: { type: Function, required: true },
  formatEffectivePeriod: { type: Function, required: true },
  typeLabel: { type: Function, required: true },
});

const emit = defineEmits(["update:modelValue", "add-component"]);

function close() {
  emit("update:modelValue", false);
}
</script>
