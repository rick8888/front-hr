<template>
  <div class="mx-auto w-full min-w-0 max-w-[1400px] px-4 py-5 sm:px-6">
    <PageHero :title="t('admin.attendance.reports.monthly.title')" :breadcrumbs="[{ label: t('admin.attendance.breadcrumb'), to: '/attendance' }, { label: t('admin.attendance.reports.monthly.crumb') }]" />

    <div v-if="error" class="mb-4 rounded-md border border-error-200 bg-error-50 px-3 py-2.5 text-sm text-error-700">{{ error }}</div>

    <SummaryBand :items="summaryItems" :loading="loading" />

    <CollapsibleFilters class="mb-4">
    <section class="panel px-4 py-3" :aria-label="t('common.filters')">
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
        <label class="text-xs font-medium text-neutral-600">
          {{ t("admin.attendance.reports.month") }}
          <input v-model="month" type="month" class="input-base mt-1" />
        </label>
        <label class="text-xs font-medium text-neutral-600">
          {{ t("common.department") }}
          <select v-model="departmentFilter" class="input-base mt-1">
            <option value="">{{ t("admin.attendance.reports.selectDepartment") }}</option>
            <option v-for="dept in departments" :key="dept" :value="dept">{{ dept }}</option>
          </select>
        </label>
        <label class="text-xs font-medium text-neutral-600">
          {{ t("common.employee") }}
          <select v-model="employeeFilter" class="input-base mt-1">
            <option value="">{{ t("admin.attendance.reports.selectEmployee") }}</option>
            <option v-for="employee in employees" :key="employee.id" :value="employee.id">
              {{ employee.name || employee.full_name }}
            </option>
          </select>
        </label>
        <div class="flex items-center gap-2">
          <button type="button" class="btn-outline" :disabled="loading" @click="applyFilters">
            <ListFilter class="h-4 w-4" aria-hidden="true" />
            {{ t("admin.attendance.reports.monthly.apply") }}
          </button>
          <button type="button" class="btn-ghost" :disabled="loading" @click="resetFilters">
            <RotateCcw class="h-4 w-4" aria-hidden="true" />
            {{ t("common.reset") }}
          </button>
        </div>
      </div>
    </section>
    </CollapsibleFilters>

    <ListingTableShell
      search-id="report-search"
      :search-placeholder="t('common.search')"
      add-button-label=""
      :title="t('admin.attendance.reports.monthly.tableTitle')"
      :total="filtered.length"
      :range-from="filtered.length ? start + 1 : 0"
      :range-to="end"
      :current-page="page"
      :page-count="totalPages"
      :page-size="pageSize"
      :search-query="search"
      :page-size-options="[10, 25, 50, 100]"
      @update:current-page="page = $event"
      @update:page-size="pageSize = $event"
      @update:search-query="search = $event"
    >
          <thead>
            <tr>
              <th>{{ t("common.employee") }}</th>
              <th>{{ t("admin.attendance.reports.monthly.col.present") }}</th>
              <th>{{ t("admin.attendance.reports.monthly.col.absent") }}</th>
              <th>{{ t("admin.attendance.reports.monthly.col.late") }}</th>
              <th>{{ t("admin.attendance.reports.monthly.col.half") }}</th>
              <th>{{ t("admin.attendance.reports.monthly.col.workingHours") }}</th>
              <th>{{ t("admin.attendance.reports.monthly.col.lateHours") }}</th>
              <th>{{ t("admin.attendance.reports.monthly.col.earlyHours") }}</th>
              <th>{{ t("admin.attendance.reports.monthly.col.overtimeHours") }}</th>
              <th>{{ t("admin.attendance.reports.monthly.col.pct") }}</th>
              <th>{{ t("common.actions") }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading">
              <td colspan="11" class="!py-12 text-center text-neutral-500">
                <span class="inline-flex items-center gap-2">
                  <span
                    class="inline-block h-4 w-4 animate-spin rounded-full border-2 border-neutral-200 border-t-secondary-500"
                    aria-hidden="true"
                  />
                  {{ t("common.loading") }}
                </span>
              </td>
            </tr>
            <tr v-else-if="!paginated.length">
              <td colspan="11" class="!py-12 text-center text-neutral-500">{{ t("admin.attendance.reports.monthly.empty") }}</td>
            </tr>
            <template v-else>
              <tr v-for="row in paginated" :key="row.employeeId">
                <td>
                  <div class="flex items-center gap-3 min-w-0">
                    <EmployeeAvatar
                      :name="row.name"
                      :avatar-url="row.avatarUrl"
                      size-class="h-9 w-9 text-xs font-semibold"
                      fallback-class="text-secondary-800 bg-secondary-100"
                    />
                    <div class="min-w-0">
                      <p class="font-semibold text-neutral-900 truncate">{{ row.name }}</p>
                      <p class="text-xs text-neutral-500">{{ row.code }}</p>
                    </div>
                  </div>
                </td>
                <td>
                  <span class="inline-flex px-2 py-0.5 rounded text-xs font-medium bg-success-100 text-success-700">{{ row.presentDays }}</span>
                </td>
                <td>
                  <span class="inline-flex px-2 py-0.5 rounded text-xs font-medium bg-error-100 text-error-700">{{ row.absentDays }}</span>
                </td>
                <td class="text-neutral-700">{{ row.lateDays }}</td>
                <td class="text-neutral-700">{{ row.halfDays }}</td>
                <td class="text-neutral-700">{{ formatDuration(row.workingMinutes) }}</td>
                <td class="text-neutral-700">{{ formatDuration(row.lateMinutes) }}</td>
                <td class="text-neutral-700">{{ formatDuration(row.earlyOutMinutes) }}</td>
                <td class="text-neutral-700">{{ formatDuration(row.overtimeMinutes) }}</td>
                <td>
                  <span class="badge" :class="row.attendancePct >= 75 ? 'badge-success' : 'badge-error'">
                    {{ row.attendancePct }}%
                  </span>
                </td>
                <td class="text-right">
                  <TableRowMenu
                    :open="openMenuId === row.employeeId"
                    :aria-label="t('common.actions')"
                    width-class="w-48"
                    @toggle="openMenuId = openMenuId === row.employeeId ? null : row.employeeId"
                    @close="openMenuId = null"
                  >
                    <RouterLink to="/attendance/reports/daily" role="menuitem" class="menu-item">
                      {{ t("admin.attendance.reports.monthly.viewDaily") }}
                    </RouterLink>
                    <RouterLink to="/attendance" role="menuitem" class="menu-item">
                      {{ t("admin.attendance.reports.monthly.viewRecords") }}
                    </RouterLink>
                  </TableRowMenu>
                </td>
              </tr>
            </template>
          </tbody>
    </ListingTableShell>
  </div>
</template>

<script setup>
import CollapsibleFilters from "../../../components/common/CollapsibleFilters.vue";
import { computed, h, onMounted, onUnmounted, ref } from "vue";
import {
  formatDuration,
  useMonthlyAttendanceSummary,
} from "../composables/useMonthlyAttendanceSummary.js";
import { useI18n } from "../../../i18n/index.js";
import { ListFilter, RotateCcw } from "lucide-vue-next";
import PageHero from "../../../components/common/PageHero.vue";
import TableRowMenu from "../../../components/common/TableRowMenu.vue";
import SummaryBand from "../../../components/common/SummaryBand.vue";
import ListingTableShell from "../../../components/leave-management/ListingTableShell.vue";
import EmployeeAvatar from "../../../components/common/EmployeeAvatar.vue";

const { t, locale } = useI18n();

const openMenuId = ref(null);

const {
  employees,
  loading,
  error,
  month,
  departmentFilter,
  employeeFilter,
  departments,
  search,
  page,
  pageSize,
  kpis,
  filtered,
  totalPages,
  start,
  end,
  paginated,
  loadData,
  applyFilters,
  resetFilters,
} = useMonthlyAttendanceSummary();

const svg = (d) => () =>
  h("svg", { class: "w-5 h-5", fill: "none", stroke: "currentColor", viewBox: "0 0 24 24" }, [
    h("path", { "stroke-linecap": "round", "stroke-linejoin": "round", "stroke-width": "2", d }),
  ]);

const kpiCards = computed(() => {
  void locale.value;
  return [
    {
      label: t("admin.attendance.reports.monthly.kpi.employees"),
      value: kpis.value.totalEmployees,
      icon: svg("M17 20h5v-2a4 4 0 00-3-3.87M9 20H4v-2a4 4 0 013-3.87m6-1.13a4 4 0 10-4-4 4 4 0 004 4zm6-4a3 3 0 11-3-3"),
      iconBg: "bg-secondary-100",
      iconText: "text-secondary-600",
    },
    {
      label: t("admin.attendance.reports.monthly.kpi.avgAttendance"),
      value: `${kpis.value.averageAttendance}%`,
      icon: svg("M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"),
      iconBg: "bg-success-100",
      iconText: "text-success-600",
    },
    {
      label: t("admin.attendance.reports.monthly.kpi.workingHours"),
      value: formatDuration(kpis.value.totalWorkingMinutes, { long: true }),
      icon: svg("M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"),
      iconBg: "bg-info-100",
      iconText: "text-info-600",
    },
    {
      label: t("admin.attendance.reports.monthly.kpi.overtime"),
      value: formatDuration(kpis.value.totalOvertimeMinutes, { long: true }),
      icon: svg("M12 9v3m0 3h.01M12 3a9 9 0 100 18 9 9 0 000-18z"),
      iconBg: "bg-warning-100",
      iconText: "text-warning-600",
    },
  ];
});

function closeMenus() {
  openMenuId.value = null;
}

onMounted(() => {
  loadData();
  document.addEventListener("click", closeMenus);
});

onUnmounted(() => {
  document.removeEventListener("click", closeMenus);
});

const summaryItems = computed(() => kpiCards.value.map((kpi) => ({ key: kpi.label, label: kpi.label, value: kpi.value })));
</script>
