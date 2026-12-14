<template>
  <div class="space-y-4">
    <Card :title="t('admin.employees.view.leaveBalance')">
      <div
        v-if="loading"
        class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
        aria-busy="true"
      >
        <div
          v-for="i in 4"
          :key="'lb-sk-' + i"
          class="rounded-xl border border-neutral-200 p-4"
        >
          <div class="flex items-start justify-between">
            <Skeleton rounded="rounded-lg" box-class="h-9 w-9" />
            <Skeleton box-class="h-5 w-10" />
          </div>
          <Skeleton box-class="h-4 w-28 mt-3" />
          <Skeleton box-class="h-3 w-36 mt-2" />
          <Skeleton box-class="h-1.5 w-full mt-2" rounded="rounded-full" />
        </div>
      </div>
      <EmptyState
        v-else-if="leaveBalances.length === 0"
        :message="t('admin.employees.view.emptyBalances')"
      >
        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
      </EmptyState>
      <div v-else class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          v-for="lt in leaveBalances"
          :key="lt.name"
          class="rounded-xl border border-neutral-200 p-4 hover:shadow-sm transition-shadow"
        >
          <div class="flex items-start justify-between">
            <div
              class="w-9 h-9 rounded-lg bg-neutral-100 text-neutral-500 flex items-center justify-center"
            >
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
            </div>
            <span
              class="px-2 py-0.5 rounded bg-error-50 text-error-600 text-xs font-semibold"
            >
              {{ lt.remaining.toFixed(1) }}
            </span>
          </div>
          <div class="mt-3 text-sm font-semibold text-neutral-800">
            {{ lt.name }}
          </div>
          <div class="text-xs text-neutral-500 mt-1">
            {{ t("admin.employees.view.usedOf", { used: lt.used.toFixed(1), total: lt.total.toFixed(1) }) }}
          </div>
          <div class="mt-2 h-1.5 rounded-full bg-neutral-200 overflow-hidden">
            <div
              class="h-full rounded-full bg-secondary-500 transition-[width] duration-300"
              :style="{
                width: (lt.total > 0 ? (Number(lt.used) / Number(lt.total)) * 100 : 0) + '%',
              }"
            ></div>
          </div>
        </div>
      </div>
    </Card>

    <Card :title="t('admin.employees.view.leaveHistory')">
      <div
        v-if="loading"
        class="overflow-x-auto -mx-6 -mb-6"
        aria-busy="true"
      >
        <table v-responsive-table-cards class="min-w-full text-sm">
          <thead class="bg-neutral-50/70 text-xs uppercase text-neutral-500">
            <tr>
              <th class="px-6 py-3 text-left font-medium">{{ t("admin.employees.view.col.leaveType") }}</th>
              <th class="px-6 py-3 text-left font-medium">{{ t("admin.employees.view.col.fromDate") }}</th>
              <th class="px-6 py-3 text-left font-medium">{{ t("admin.employees.view.col.toDate") }}</th>
              <th class="px-6 py-3 text-left font-medium">{{ t("admin.employees.view.col.days") }}</th>
              <th class="px-6 py-3 text-left font-medium">{{ t("common.status") }}</th>
              <th class="px-6 py-3 text-left font-medium">{{ t("admin.employees.view.col.reason") }}</th>
              <th class="px-6 py-3 text-left font-medium">{{ t("admin.employees.view.col.appliedOn") }}</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-neutral-100">
            <tr v-for="i in 5" :key="'lh-sk-' + i">
              <td v-for="c in 7" :key="c" class="px-6 py-3">
                <Skeleton box-class="h-3.5 w-16" />
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div v-else class="overflow-x-auto -mx-6 -mb-6">
        <table v-responsive-table-cards class="min-w-full text-sm">
          <thead class="bg-neutral-50/70 text-xs uppercase text-neutral-500">
            <tr>
              <th class="px-6 py-3 text-left font-medium">{{ t("admin.employees.view.col.leaveType") }}</th>
              <th class="px-6 py-3 text-left font-medium">{{ t("admin.employees.view.col.fromDate") }}</th>
              <th class="px-6 py-3 text-left font-medium">{{ t("admin.employees.view.col.toDate") }}</th>
              <th class="px-6 py-3 text-left font-medium">{{ t("admin.employees.view.col.days") }}</th>
              <th class="px-6 py-3 text-left font-medium">{{ t("common.status") }}</th>
              <th class="px-6 py-3 text-left font-medium">{{ t("admin.employees.view.col.reason") }}</th>
              <th class="px-6 py-3 text-left font-medium">{{ t("admin.employees.view.col.appliedOn") }}</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-neutral-100">
            <tr v-if="employee.leaveHistory.length === 0">
              <td colspan="7" class="px-6 py-10 text-center text-sm text-neutral-500">
                {{ t("admin.employees.view.emptyLeave") }}
              </td>
            </tr>
            <tr v-for="(row, i) in employee.leaveHistory" :key="i">
              <td class="px-6 py-3 font-medium text-neutral-800">{{ row.type }}</td>
              <td class="px-6 py-3 text-neutral-600">{{ formatDate(row.from) }}</td>
              <td class="px-6 py-3 text-neutral-600">{{ formatDate(row.to) }}</td>
              <td class="px-6 py-3 text-neutral-700">{{ row.days }}</td>
              <td class="px-6 py-3">
                <span
                  class="inline-flex px-2 py-0.5 rounded text-xs font-medium"
                  :class="statusBadge(row.status)"
                >
                  {{ displayRecordStatus(row.status) }}
                </span>
              </td>
              <td class="px-6 py-3 text-neutral-500">{{ row.reason }}</td>
              <td class="px-6 py-3 text-neutral-500">{{ formatDate(row.appliedOn) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </Card>
  </div>
</template>

<script setup>
import { computed } from "vue";
import Skeleton from "../../common/Skeleton.vue";
import { Card, EmptyState } from "./primitives.js";
import { statusBadge, useEmployeeViewFormat } from "./useEmployeeViewFormat.js";
import { useI18n } from "../../../i18n/index.js";

/** Onglet « Congés » de la fiche employé : soldes par type et historique. */
const props = defineProps({
  employee: { type: Object, required: true },
  loading: { type: Boolean, default: false },
});

const { t } = useI18n();
const { formatDate, displayRecordStatus } = useEmployeeViewFormat();

const leaveBalances = computed(() =>
  Array.isArray(props.employee.leaveBalances) ? props.employee.leaveBalances : []
);
</script>
