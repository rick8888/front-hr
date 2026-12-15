<template>
  <div class="mx-auto w-full min-w-0 max-w-[1400px] px-4 py-5 sm:px-6">
    <PageHero :title="t('admin.attendance.reports.late.title')" :breadcrumbs="[{ label: t('admin.attendance.breadcrumb'), to: '/attendance' }, { label: t('admin.attendance.reports.late.title') }]" />

    <div v-if="error" class="mb-4 rounded-md border border-error-200 bg-error-50 px-3 py-2.5 text-sm text-error-700">{{ error }}</div>

    <CollapsibleFilters class="mb-4">
    <section class="panel px-4 py-3" :aria-label="t('common.filters')">
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
        <div class="md:col-span-2 min-w-0">
          <label class="label-base">
            {{ t("admin.attendance.reports.dateRange") }} <span class="text-error-600">*</span>
          </label>
          <div class="flex items-center gap-2 min-w-0">
            <input v-model="fromDate" type="date" class="input-base min-w-0" />
            <span class="text-neutral-400 text-xs shrink-0">{{ t("admin.attendance.reports.to") }}</span>
            <input v-model="toDate" type="date" class="input-base min-w-0" />
          </div>
        </div>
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
          {{ t("admin.attendance.reports.late.minLate") }}
          <input v-model.number="minLateMinutes" type="number" min="0" class="input-base mt-1" />
        </label>
      </div>
      <div class="flex items-center gap-2 mt-4">
        <button type="button" class="btn-outline" :disabled="loading" @click="applyFilters">
          <ListFilter class="h-4 w-4" aria-hidden="true" />
          {{ t("common.applyFilters") }}
        </button>
        <button type="button" class="btn-ghost" :disabled="loading" @click="resetFilters">
          <RotateCcw class="h-4 w-4" aria-hidden="true" />
          {{ t("common.reset") }}
        </button>
      </div>
    </section>
    </CollapsibleFilters>

    <SummaryBand :items="summaryItems" :loading="loading" />

    <!-- Charts row 1 -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
      <div class="panel p-4">
        <h3 class="mb-3 text-sm font-semibold text-neutral-900">{{ t("admin.attendance.reports.late.chart.byDay") }}</h3>
        <div v-if="loading" class="flex h-56 flex-col items-center justify-center gap-3 text-sm text-neutral-500">
          <span class="inline-block h-6 w-6 animate-spin rounded-full border-2 border-neutral-200 border-t-secondary-500" />
          {{ t("common.loading") }}
        </div>
        <BarChart v-else :items="dayOfWeekChart" />
      </div>
      <div class="panel p-4">
        <h3 class="mb-3 text-sm font-semibold text-neutral-900">{{ t("admin.attendance.reports.late.chart.trend") }}</h3>
        <div v-if="loading" class="flex h-56 flex-col items-center justify-center gap-3 text-sm text-neutral-500">
          <span class="inline-block h-6 w-6 animate-spin rounded-full border-2 border-neutral-200 border-t-secondary-500" />
          {{ t("common.loading") }}
        </div>
        <LineChart v-else :points="trend" />
      </div>
    </div>

    <!-- Charts row 2 -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-5">
      <div class="panel p-4">
        <h3 class="mb-3 text-sm font-semibold text-neutral-900">{{ t("admin.attendance.reports.late.chart.top10") }}</h3>
        <div v-if="loading" class="flex h-56 flex-col items-center justify-center gap-3 text-sm text-neutral-500">
          <span class="inline-block h-6 w-6 animate-spin rounded-full border-2 border-neutral-200 border-t-secondary-500" />
          {{ t("common.loading") }}
        </div>
        <HorizontalBarChart v-else :items="topEmployeesChart" />
      </div>
      <div class="panel p-4">
        <h3 class="mb-3 text-sm font-semibold text-neutral-900">{{ t("admin.attendance.reports.late.chart.byDept") }}</h3>
        <div v-if="loading" class="flex h-56 flex-col items-center justify-center gap-3 text-sm text-neutral-500">
          <span class="inline-block h-6 w-6 animate-spin rounded-full border-2 border-neutral-200 border-t-secondary-500" />
          {{ t("common.loading") }}
        </div>
        <HorizontalBarChart v-else-if="byDepartment.length" :items="departmentChart" />
        <p v-else class="py-16 text-center text-sm text-neutral-400">{{ t("admin.attendance.reports.noData") }}</p>
      </div>
    </div>

    <ListingTableShell
      search-id="report-search"
      :search-placeholder="t('common.search')"
      add-button-label=""
      :title="t('admin.attendance.reports.late.tableTitle')"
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
              <th>{{ t("admin.attendance.reports.late.col.day") }}</th>
              <th>{{ t("admin.attendance.col.shift") }}</th>
              <th>{{ t("admin.attendance.reports.late.col.scheduled") }}</th>
              <th>{{ t("admin.attendance.reports.late.col.actual") }}</th>
              <th>{{ t("admin.attendance.reports.late.col.duration") }}</th>
              <th>{{ t("common.reason") }}</th>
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
              <td colspan="10" class="!py-12 text-center text-neutral-500">{{ t("admin.attendance.reports.late.empty") }}</td>
            </tr>
            <template v-else>
              <tr v-for="record in paginated" :key="record.id">
                <td>
                  <p class="font-semibold text-neutral-900">{{ record.employee }}</p>
                  <p class="text-xs text-neutral-500">{{ record.employeeCode }}</p>
                </td>
                <td class="text-neutral-700">{{ record.department }}</td>
                <td class="text-neutral-700">{{ record.date }}</td>
                <td class="text-neutral-700">{{ record.day }}</td>
                <td class="text-neutral-700">{{ record.shift }}</td>
                <td class="text-neutral-700">{{ formatTime(record.scheduledTime) }}</td>
                <td class="text-neutral-700">{{ formatTime(record.checkIn) }}</td>
                <td>
                  <span class="inline-flex px-2 py-0.5 rounded text-xs font-medium bg-warning-50 text-warning-700">
                    {{ formatMinutes(record.lateMinutes) }}
                  </span>
                </td>
                <td class="text-neutral-500">—</td>
                <td>
                  <RouterLink
                    to="/attendance"
                    class="btn-icon"
                    :title="t('common.view')"
                    :aria-label="t('common.view')"
                  >
                    <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  </RouterLink>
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
import { useLateArrivalsReport } from "../composables/useLateArrivalsReport.js";
import { BarChart, HorizontalBarChart, LineChart } from "./charts.js";
import { useI18n } from "../../../i18n/index.js";
import { ListFilter, RotateCcw } from "lucide-vue-next";
import PageHero from "../../../components/common/PageHero.vue";
import SummaryBand from "../../../components/common/SummaryBand.vue";
import ListingTableShell from "../../../components/leave-management/ListingTableShell.vue";

const { t, bcp47, locale } = useI18n();

const {
  employees,
  loading,
  error,
  fromDate,
  toDate,
  departmentFilter,
  employeeFilter,
  minLateMinutes,
  departments,
  search,
  page,
  pageSize,
  kpis,
  byDayOfWeek,
  trend,
  topEmployees,
  byDepartment,
  filtered,
  totalPages,
  start,
  end,
  paginated,
  loadData,
  applyFilters,
  resetFilters,
} = useLateArrivalsReport();

const dayOfWeekChart = computed(() => {
  void locale.value;
  return byDayOfWeek.value.map((entry) => ({
    label: t(`admin.attendance.weekday.${entry.day}`),
    value: entry.count,
  }));
});
const topEmployeesChart = computed(() =>
  topEmployees.value.map((entry) => ({ label: entry.name, value: entry.count }))
);
const departmentChart = computed(() =>
  byDepartment.value.map((entry) => ({ label: entry.name, value: entry.count }))
);

function formatTime(value) {
  if (!value) return "—";
  const [hours, minutes] = String(value).split(":");
  return new Date(2000, 0, 1, Number(hours), Number(minutes))
    .toLocaleTimeString(bcp47.value, { hour: "numeric", minute: "2-digit" });
}

onMounted(() => {
  loadData();
});

const summaryItems = computed(() => [
    { key: "total", label: t("admin.attendance.reports.late.kpi.total"), value: kpis.value.total, dot: "bg-warning-600" },
    { key: "avg", label: t("admin.attendance.reports.late.kpi.avg"), value: kpis.value.avgLateMinutes },
    {
      key: "mostLate",
      label: t("admin.attendance.reports.late.kpi.mostLate"),
      value: kpis.value.mostLateEmployee || t("admin.attendance.reports.noData"),
      valueClass: "truncate",
    },
  ]);
</script>
