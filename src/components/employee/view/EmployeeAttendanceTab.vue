<template>
  <div class="space-y-4">
    <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      <KpiCard
        :label="t('admin.employees.view.attendanceRate')"
        :value="`${Number(employee.kpis.attendanceRate || 0).toFixed(1)}%`"
        :loading="loading"
        :sub="t('admin.employees.view.last30Days')"
        icon-bg="bg-success-50"
        icon-color="text-success-600"
      >
        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
      </KpiCard>
      <KpiCard
        :label="t('admin.employees.view.presentDays')"
        :value="employee.kpis.presentDays"
        :loading="loading"
        :sub="t('admin.employees.view.outOf', { n: employee.kpis.plannedDays || 0 })"
        icon-bg="bg-secondary-50"
        icon-color="text-secondary-500"
      >
        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>
      </KpiCard>
      <KpiCard
        :label="t('admin.employees.view.lateArrivals')"
        :value="employee.kpis.lateArrivals"
        :loading="loading"
        :sub="t('admin.employees.view.last30Days')"
        icon-bg="bg-warning-50"
        icon-color="text-warning-600"
      >
        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
      </KpiCard>
      <KpiCard
        :label="t('admin.employees.view.absentDays')"
        :value="employee.kpis.absentDays"
        :loading="loading"
        :sub="t('admin.employees.view.last30Days')"
        icon-bg="bg-error-50"
        icon-color="text-error-600"
      >
        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
      </KpiCard>
    </div>

    <Card :title="t('admin.employees.view.attendanceLog')">
      <div
        v-if="loading"
        class="overflow-x-auto -mx-6 -mb-6"
        aria-busy="true"
      >
        <table v-responsive-table-cards class="min-w-full text-sm">
          <thead class="bg-neutral-50/70 text-xs uppercase text-neutral-500">
            <tr>
              <th class="px-6 py-3 text-left font-medium">{{ t("admin.employees.view.col.date") }}</th>
              <th class="px-6 py-3 text-left font-medium">{{ t("admin.employees.view.col.day") }}</th>
              <th class="px-6 py-3 text-left font-medium">{{ t("admin.employees.view.col.shift") }}</th>
              <th class="px-6 py-3 text-left font-medium">{{ t("admin.employees.view.col.checkIn") }}</th>
              <th class="px-6 py-3 text-left font-medium">{{ t("admin.employees.view.col.checkOut") }}</th>
              <th class="px-6 py-3 text-left font-medium">{{ t("admin.employees.view.col.workHours") }}</th>
              <th class="px-6 py-3 text-left font-medium">{{ t("common.status") }}</th>
              <th class="px-6 py-3 text-left font-medium">{{ t("admin.employees.view.col.remarks") }}</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-neutral-100">
            <tr v-for="i in 6" :key="'att-sk-' + i">
              <td v-for="c in 8" :key="c" class="px-6 py-3">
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
              <th class="px-6 py-3 text-left font-medium">{{ t("admin.employees.view.col.date") }}</th>
              <th class="px-6 py-3 text-left font-medium">{{ t("admin.employees.view.col.day") }}</th>
              <th class="px-6 py-3 text-left font-medium">{{ t("admin.employees.view.col.shift") }}</th>
              <th class="px-6 py-3 text-left font-medium">{{ t("admin.employees.view.col.checkIn") }}</th>
              <th class="px-6 py-3 text-left font-medium">{{ t("admin.employees.view.col.checkOut") }}</th>
              <th class="px-6 py-3 text-left font-medium">{{ t("admin.employees.view.col.workHours") }}</th>
              <th class="px-6 py-3 text-left font-medium">{{ t("common.status") }}</th>
              <th class="px-6 py-3 text-left font-medium">{{ t("admin.employees.view.col.remarks") }}</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-neutral-100">
            <tr v-if="employee.attendanceLog.length === 0">
              <td colspan="8" class="px-6 py-10 text-center text-sm text-neutral-500">
                {{ t("admin.employees.view.emptyAttendance") }}
              </td>
            </tr>
            <tr v-for="(row, i) in employee.attendanceLog" :key="i">
              <td class="px-6 py-3 text-neutral-700">{{ formatDate(row.date) }}</td>
              <td class="px-6 py-3 text-neutral-600">{{ row.day }}</td>
              <td class="px-6 py-3 text-neutral-600">{{ row.shift }}</td>
              <td class="px-6 py-3 text-neutral-700">{{ row.checkIn }}</td>
              <td class="px-6 py-3 text-neutral-700">{{ row.checkOut }}</td>
              <td class="px-6 py-3 text-neutral-700">{{ row.workHours }}</td>
              <td class="px-6 py-3">
                <span
                  class="inline-flex px-2 py-0.5 rounded text-xs font-medium"
                  :class="statusBadge(row.status)"
                >
                  {{ displayRecordStatus(row.status) }}
                </span>
              </td>
              <td class="px-6 py-3 text-neutral-500">{{ row.remarks || "—" }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </Card>
  </div>
</template>

<script setup>
import Skeleton from "../../common/Skeleton.vue";
import { Card, KpiCard } from "./primitives.js";
import { statusBadge, useEmployeeViewFormat } from "./useEmployeeViewFormat.js";
import { useI18n } from "../../../i18n/index.js";

/** Onglet « Présences » de la fiche employé : indicateurs et journal. */
defineProps({
  employee: { type: Object, required: true },
  loading: { type: Boolean, default: false },
});

const { t } = useI18n();
const { formatDate, displayRecordStatus } = useEmployeeViewFormat();
</script>
