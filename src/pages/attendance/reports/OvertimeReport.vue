<template>
  <div class="mx-auto w-full min-w-0 max-w-[1400px] px-4 py-5 sm:px-6">
    <PageHero :title="t('admin.attendance.reports.overtime.title')" :breadcrumbs="[{ label: t('admin.attendance.breadcrumb'), to: '/attendance' }, { label: t('admin.attendance.reports.overtime.crumb') }]" />

    <div v-if="error" class="mb-4 rounded-md border border-error-200 bg-error-50 px-3 py-2.5 text-sm text-error-700">{{ error }}</div>

    <SummaryBand :items="summaryItems" :loading="loading" />

    <CollapsibleFilters class="mb-4">
    <section class="panel px-4 py-3" :aria-label="t('common.filters')">
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
        <label class="block text-xs font-medium text-neutral-600">
          {{ t("admin.attendance.reports.startDate") }}
          <input v-model="startDate" type="date" class="input-base min-w-0 mt-1" />
        </label>
        <label class="block text-xs font-medium text-neutral-600">
          {{ t("admin.attendance.reports.endDate") }}
          <input v-model="endDate" type="date" class="input-base min-w-0 mt-1" />
        </label>
        <label class="block text-xs font-medium text-neutral-600">
          {{ t("common.department") }}
          <select v-model="departmentFilter" class="input-base mt-1">
            <option value="">{{ t("admin.attendance.reports.allDepartments") }}</option>
            <option v-for="dept in departments" :key="dept" :value="dept">{{ dept }}</option>
          </select>
        </label>
        <label class="block text-xs font-medium text-neutral-600">
          {{ t("common.employee") }}
          <select v-model="employeeFilter" class="input-base mt-1">
            <option value="">{{ t("admin.attendance.reports.allEmployees") }}</option>
            <option v-for="employee in employees" :key="employee.id" :value="employee.id">
              {{ employee.name || employee.full_name }}
            </option>
          </select>
        </label>
        <label class="block text-xs font-medium text-neutral-600">
          {{ t("admin.attendance.reports.overtime.minHours") }}
          <input
            v-model="minOvertimeHours"
            type="number"
            min="0"
            step="0.5"
            placeholder="0.00"
            class="input-base mt-1"
          />
        </label>
        <label class="block text-xs font-medium text-neutral-600">
          {{ t("admin.attendance.reports.overtime.dayType") }}
          <select v-model="dayTypeFilter" class="input-base mt-1">
            <option v-for="type in dayTypeOptions" :key="type.value || 'all'" :value="type.value">
              {{ type.label }}
            </option>
          </select>
        </label>
        <label class="block text-xs font-medium text-neutral-600">
          {{ t("admin.attendance.reports.overtime.approvalStatus") }}
          <select v-model="approvalStatusFilter" class="input-base mt-1">
            <option value="">{{ t("admin.attendance.regularizations.allStatus") }}</option>
            <option v-for="opt in statusOptions" :key="opt.value" :value="opt.value">
              {{ opt.label }}
            </option>
          </select>
        </label>
        <div class="flex items-end gap-2">
          <button type="button" class="btn-outline" :disabled="loading" @click="applyFilters">
            <ListFilter class="h-4 w-4" aria-hidden="true" />
            {{ t("admin.attendance.reports.overtime.apply") }}
          </button>
          <button type="button" class="btn-ghost" :disabled="loading" @click="resetFilters">
            <RotateCcw class="h-4 w-4" aria-hidden="true" />
            {{ t("common.reset") }}
          </button>
        </div>
      </div>
    </section>
    </CollapsibleFilters>

    <!-- Charts row 1 -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
      <div class="panel p-4">
        <h3 class="mb-3 text-sm font-semibold text-neutral-900">{{ t("admin.attendance.reports.overtime.chart.byDept") }}</h3>
        <div v-if="loading" class="flex h-56 flex-col items-center justify-center gap-3 text-sm text-neutral-500">
          <span class="inline-block h-6 w-6 animate-spin rounded-full border-2 border-neutral-200 border-t-secondary-500" />
          {{ t("common.loading") }}
        </div>
        <template v-else>
          <HorizontalBarChart :items="byDepartment" />
          <p class="text-center text-xs font-semibold text-neutral-600 mt-2">{{ t("admin.attendance.reports.overtime.chart.hours") }}</p>
        </template>
      </div>
      <div class="panel p-4">
        <h3 class="mb-3 text-sm font-semibold text-neutral-900">{{ t("admin.attendance.reports.overtime.chart.breakdown") }}</h3>
        <div v-if="loading" class="flex h-56 flex-col items-center justify-center gap-3 text-sm text-neutral-500">
          <span class="inline-block h-6 w-6 animate-spin rounded-full border-2 border-neutral-200 border-t-secondary-500" />
          {{ t("common.loading") }}
        </div>
        <DonutChart
          v-else
          :segments="breakdown"
          :center-label="t('admin.attendance.reports.overtime.centerLabel')"
          :center-value="t('admin.attendance.reports.overtime.hrs', { value: kpis.totalHours })"
        />
      </div>
    </div>

    <!-- Monthly trend -->
    <div class="panel mb-4 p-4">
      <h3 class="mb-3 text-sm font-semibold text-neutral-900">{{ t("admin.attendance.reports.overtime.chart.monthly") }}</h3>
      <div v-if="loading" class="flex h-56 flex-col items-center justify-center gap-3 text-sm text-neutral-500">
        <span class="inline-block h-6 w-6 animate-spin rounded-full border-2 border-neutral-200 border-t-secondary-500" />
        {{ t("common.loading") }}
      </div>
      <template v-else>
        <ComboChart
          :items="monthlyTrend"
          :bar-label="t('admin.attendance.reports.overtime.barLabel')"
          :line-label="t('admin.attendance.reports.overtime.lineLabel')"
        />
        <p class="text-center text-xs font-semibold text-neutral-600 mt-2">{{ t("admin.attendance.reports.overtime.chart.month") }}</p>
      </template>
    </div>

    <ListingTableShell
      search-id="report-search"
      :search-placeholder="t('common.search')"
      add-button-label=""
      :title="t('admin.attendance.reports.overtime.tableTitle')"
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
              <th>{{ t("common.department") }}</th>
              <th>{{ t("common.date") }}</th>
              <th>{{ t("admin.attendance.reports.overtime.dayType") }}</th>
              <th>{{ t("admin.attendance.reports.overtime.col.shiftDetails") }}</th>
              <th>{{ t("admin.attendance.reports.overtime.col.checkTimes") }}</th>
              <th>{{ t("admin.attendance.reports.overtime.col.workingHours") }}</th>
              <th>{{ t("admin.attendance.reports.overtime.col.overtimeHours") }}</th>
              <th>{{ t("admin.attendance.reports.overtime.approvalStatus") }}</th>
              <th>{{ t("common.actions") }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading">
              <td colspan="10" class="!py-12 text-center text-neutral-500">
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
              <td colspan="10" class="!py-12 text-center text-neutral-500">{{ t("admin.attendance.reports.overtime.empty") }}</td>
            </tr>
            <template v-else>
              <tr v-for="record in paginated" :key="record.id">
                <td>
                  <p class="font-semibold text-neutral-900">{{ record.employee }}</p>
                  <p class="text-xs text-neutral-500">{{ record.employeeCode }}</p>
                </td>
                <td class="text-neutral-700">{{ record.department }}</td>
                <td class="whitespace-nowrap text-neutral-700">{{ record.date }}</td>
                <td>
                  <span
                    class="inline-flex px-2 py-0.5 rounded text-xs font-medium capitalize"
                    :class="dayTypeClass(record.dayType)"
                  >
                    {{ dayTypeLabel(record.dayType) }}
                  </span>
                </td>
                <td class="text-neutral-700">
                  <p>{{ record.shift }}</p>
                  <p v-if="record.shiftStart" class="text-xs text-neutral-500">
                    {{ record.shiftStart }} - {{ record.shiftEnd }}
                  </p>
                </td>
                <td class="text-neutral-700">
                  {{ record.checkIn || "—" }} - {{ record.checkOut || "—" }}
                </td>
                <td class="text-neutral-700">{{ formatMinutes(record.workingMinutes) }}</td>
                <td>
                  <span class="badge badge-primary">
                    {{ formatMinutes(record.overtimeMinutes) }}
                  </span>
                </td>
                <td>
                  <span
                    v-if="record.approvalStatus"
                    :class="[
                      'inline-flex px-2 py-0.5 rounded text-xs font-medium',
                      approvalStatusClass(record.approvalStatus),
                    ]"
                  >
                    {{ approvalStatusLabel(record.approvalStatus) }}
                  </span>
                  <span v-else class="text-neutral-500">—</span>
                </td>
                <td>
                  <RouterLink to="/attendance" class="text-primary-700 hover:underline">{{ t("common.view") }}</RouterLink>
                </td>
              </tr>
            </template>
          </tbody>
    </ListingTableShell>
  </div>
</template>

<script setup>
import CollapsibleFilters from "../../../components/common/CollapsibleFilters.vue";
import { computed, onMounted } from "vue";
import { formatMinutes } from "../composables/useAttendanceRecords.js";
import { useOvertimeReport } from "../composables/useOvertimeReport.js";
import { ComboChart, DonutChart, HorizontalBarChart } from "./charts.js";
import { useI18n } from "../../../i18n/index.js";
import { ListFilter, RotateCcw } from "lucide-vue-next";
import PageHero from "../../../components/common/PageHero.vue";
import SummaryBand from "../../../components/common/SummaryBand.vue";
import ListingTableShell from "../../../components/leave-management/ListingTableShell.vue";

const { t } = useI18n();

const {
  employees,
  loading,
  error,
  startDate,
  endDate,
  departmentFilter,
  employeeFilter,
  minOvertimeHours,
  dayTypeFilter,
  dayTypeOptions,
  dayTypeName,
  approvalStatusFilter,
  statusOptions,
  approvalStatusLabel,
  approvalStatusClass,
  departments,
  search,
  page,
  pageSize,
  kpis,
  byDepartment,
  breakdown,
  monthlyTrend,
  filtered,
  totalPages,
  start,
  end,
  paginated,
  loadData,
  applyFilters,
  resetFilters,
} = useOvertimeReport();

function dayTypeClass(type) {
  if (type === "weekend") return "bg-info-50 text-info-700";
  if (type === "holiday") return "bg-warning-50 text-warning-700";
  return "bg-neutral-100 text-neutral-600";
}

function dayTypeLabel(dayType) {
  return dayTypeName(dayType);
}

onMounted(() => {
  loadData();
});

const summaryItems = computed(() => [
    { key: "total", label: t("admin.attendance.reports.overtime.kpi.total"), value: kpis.value.totalHours },
    { key: "employees", label: t("admin.attendance.reports.overtime.kpi.employees"), value: kpis.value.employeesWithOvertime },
    { key: "avg", label: t("admin.attendance.reports.overtime.kpi.avg"), value: kpis.value.avgHoursPerEmployee },
    { key: "weekend", label: t("admin.attendance.reports.overtime.kpi.weekend"), value: kpis.value.weekendHours },
  ]);
</script>
