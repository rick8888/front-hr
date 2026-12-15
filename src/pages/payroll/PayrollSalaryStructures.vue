<template>
  <div class="mx-auto w-full min-w-0 max-w-[1400px] px-4 py-5 sm:px-6">
    <PageHero
      :title="t('admin.payroll.structures.title')"
      :subtitle="t('admin.payroll.structures.subtitle')"
    >
      <template #actions>
        <button type="button" class="btn-primary" @click="goToBuilder()">
          <Plus class="h-4 w-4" aria-hidden="true" />
          {{ t("admin.payroll.structures.assign") }}
        </button>
      </template>
    </PageHero>

    <div
      v-if="error"
      class="mb-4 rounded-md border border-error-200 bg-error-50 px-3 py-2.5 text-sm text-error-700"
      role="alert"
    >
      {{ error }}
    </div>

    <!-- Règle métier : salaire de base obligatoire -->
    <div
      class="mb-4 flex gap-2.5 rounded-md border border-primary-200 bg-primary-50 px-3 py-2.5 text-[13px] text-neutral-700"
    >
      <Info class="mt-0.5 h-4 w-4 shrink-0 text-primary-600" aria-hidden="true" />
      <p>
        <span class="font-medium text-neutral-900">{{ t("admin.payroll.structures.alertTitle") }}.</span>
        {{ t("admin.payroll.structures.alertText") }}
      </p>
    </div>

    <SummaryBand
      :items="summaryItems"
      :loading="loading"
      :aria-label="t('admin.payroll.structures.summaryLabel')"
    />

    <!-- Liste -->
    <section class="panel overflow-hidden">
      <header class="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 px-4 py-3">
        <div class="min-w-0">
          <h2 class="text-sm font-semibold text-neutral-900">
            {{ t("admin.payroll.structures.tableTitle") }}
            <span v-if="!loading" class="ml-1 font-normal tabular-nums text-neutral-500">
              {{ filteredEmployees.length }}
            </span>
          </h2>
          <p class="text-xs text-neutral-500">{{ t("admin.payroll.structures.tableSubtitle") }}</p>
        </div>
        <div class="relative w-full sm:w-64">
          <Search
            class="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400"
            aria-hidden="true"
          />
          <input
            v-model="tableSearch"
            type="search"
            class="input-base pl-8"
            :placeholder="t('admin.payroll.structures.searchPlaceholder')"
            :aria-label="t('admin.payroll.structures.searchPlaceholder')"
          />
        </div>
      </header>

      <!-- Filtres serveur -->
      <form
        class="grid gap-3 border-b border-neutral-200 bg-neutral-50 px-4 py-3 md:grid-cols-2 lg:grid-cols-[repeat(3,minmax(0,15rem))_auto] lg:items-end"
        :aria-label="t('admin.payroll.structures.filtersLabel')"
        @submit.prevent="applyFilters"
      >
        <div>
          <label for="ss-filter-status" class="label-base">{{ t("admin.payroll.structures.filterStatus") }}</label>
          <select id="ss-filter-status" v-model="filters.status" class="input-base">
            <option value="all">{{ t("admin.payroll.filter.allEmployees") }}</option>
            <option value="complete">{{ t("admin.payroll.structures.status.complete") }}</option>
            <option value="incomplete">{{ t("admin.payroll.structures.status.incomplete") }}</option>
            <option value="none">{{ t("admin.payroll.structures.status.notConfigured") }}</option>
          </select>
        </div>
        <div>
          <label for="ss-filter-department" class="label-base">{{ t("common.department") }}</label>
          <select id="ss-filter-department" v-model="filters.departmentId" class="input-base">
            <option value="all">{{ t("admin.payroll.filter.allDepartments") }}</option>
            <option v-for="d in departments" :key="d.id" :value="d.id">{{ d.name }}</option>
          </select>
        </div>
        <div>
          <label for="ss-filter-employee" class="label-base">
            {{ t("admin.payroll.structures.searchEmployeeLabel") }}
          </label>
          <input
            id="ss-filter-employee"
            v-model="filters.employeeQuery"
            type="search"
            class="input-base"
            :placeholder="t('admin.payroll.structures.searchEmployee')"
          />
        </div>
        <div class="flex flex-wrap gap-2">
          <button type="submit" class="btn-outline" :disabled="loading">
            <span
              v-if="loading"
              class="h-3.5 w-3.5 animate-spin rounded-full border-2 border-neutral-300 border-t-primary-600"
              aria-hidden="true"
            />
            <ListFilter v-else class="h-4 w-4" aria-hidden="true" />
            {{ t("common.applyFilters") }}
          </button>
          <button type="button" class="btn-ghost" :disabled="loading" @click="resetFilters">
            <RotateCcw class="h-4 w-4" aria-hidden="true" />
            {{ t("common.reset") }}
          </button>
        </div>
      </form>

      <div class="overflow-x-auto">
        <table v-responsive-table-cards class="data-table min-w-[960px]">
          <thead>
            <tr>
              <th class="min-w-[220px]">{{ t("admin.payroll.structures.col.employee") }}</th>
              <th>{{ t("admin.payroll.structures.col.status") }}</th>
              <th>{{ t("admin.payroll.structures.col.components") }}</th>
              <th class="num">{{ t("admin.payroll.structures.col.baseSalary") }}</th>
              <th class="num">{{ t("admin.payroll.structures.col.totalFixed") }}</th>
              <th>{{ t("admin.payroll.structures.col.lastUpdated") }}</th>
              <th class="w-12"><span class="sr-only">{{ t("common.actions") }}</span></th>
            </tr>
          </thead>

          <tbody v-if="loading" aria-busy="true">
            <tr v-for="n in 6" :key="`sk-${n}`">
              <td>
                <div class="flex items-center gap-2.5">
                  <div class="h-8 w-8 animate-pulse rounded-full bg-neutral-100" />
                  <div class="space-y-1.5">
                    <div class="h-3.5 w-32 animate-pulse rounded bg-neutral-100" />
                    <div class="h-3 w-16 animate-pulse rounded bg-neutral-100" />
                  </div>
                </div>
              </td>
              <td><div class="h-5 w-20 animate-pulse rounded bg-neutral-100" /></td>
              <td><div class="h-3.5 w-12 animate-pulse rounded bg-neutral-100" /></td>
              <td><div class="ml-auto h-3.5 w-20 animate-pulse rounded bg-neutral-100" /></td>
              <td><div class="ml-auto h-3.5 w-20 animate-pulse rounded bg-neutral-100" /></td>
              <td><div class="h-3.5 w-20 animate-pulse rounded bg-neutral-100" /></td>
              <td />
            </tr>
          </tbody>

          <tbody v-else-if="filteredEmployees.length === 0">
            <tr>
              <td colspan="7" class="!py-12 text-center text-sm text-neutral-500">
                {{ hasActiveFilters ? t("admin.payroll.structures.emptySearch") : t("admin.payroll.structures.empty") }}
              </td>
            </tr>
          </tbody>

          <tbody v-else>
            <tr v-for="row in paginatedRows" :key="row.id">
              <td>
                <div class="flex items-center gap-2.5">
                  <EmployeeAvatar
                    :name="row.name"
                    :avatar-url="row.avatarUrl"
                    size-class="h-8 w-8 text-xs font-semibold"
                    fallback-class="text-white"
                    :style="{ backgroundColor: avatarColor(row.name) }"
                  />
                  <div class="min-w-0">
                    <p class="truncate font-medium text-neutral-900">{{ row.name }}</p>
                    <p class="text-xs tabular-nums text-neutral-500">{{ row.empCode }}</p>
                  </div>
                </div>
              </td>
              <td>
                <span :class="STATUS_BADGE[row.structureStatus] || STATUS_BADGE.none">
                  <span class="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
                  {{ statusLabel(row.structureStatus) }}
                </span>
              </td>
              <td>
                <template v-if="row.expectedCount > 0">
                  <span class="tabular-nums text-neutral-900">{{ row.assignedCount }} / {{ row.expectedCount }}</span>
                  <p class="whitespace-nowrap text-xs text-neutral-500">
                    <template v-if="row.structureStatus === 'complete'">
                      {{ t("admin.payroll.structures.catalogComplete") }}
                    </template>
                    <template v-else-if="row.assignedCount > 0">
                      {{ t("admin.payroll.structures.missingCount", { n: row.expectedCount - row.assignedCount }) }}
                    </template>
                    <template v-else>{{ t("admin.payroll.structures.noneAssigned") }}</template>
                  </p>
                </template>
                <span v-else class="tabular-nums text-neutral-400">0</span>
              </td>
              <td class="num whitespace-nowrap">
                <span v-if="row.baseSalary != null" class="font-medium text-neutral-900">
                  {{ formatMoney(row.baseSalary, row.currency) }}
                </span>
                <span v-else class="text-neutral-400">—</span>
              </td>
              <td class="num whitespace-nowrap">
                <template v-if="row.totalFixed != null">
                  {{ formatMoney(row.totalFixed, row.currency) }}
                  <span v-if="row.hasVariablePercent" class="text-neutral-500">+ %</span>
                </template>
                <span v-else class="text-neutral-400">—</span>
              </td>
              <td class="whitespace-nowrap text-neutral-600">{{ row.lastUpdatedLabel }}</td>
              <td class="text-right">
                <TableRowMenu
                  :open="openMenuId === row.id"
                  :aria-label="t('common.actions')"
                  width-class="w-52"
                  @toggle="toggleMenu(row.id)"
                  @close="openMenuId = null"
                >
                  <button type="button" role="menuitem" class="menu-item" @click="openViewDetails(row)">
                    <Eye class="h-4 w-4 text-neutral-500" aria-hidden="true" />
                    {{ t("admin.payroll.structures.action.view") }}
                  </button>
                  <button type="button" role="menuitem" class="menu-item" @click="goToBuilder(row.id)">
                    <Plus class="h-4 w-4 text-neutral-500" aria-hidden="true" />
                    {{ t("admin.payroll.structures.action.addComponent") }}
                  </button>
                  <button type="button" role="menuitem" class="menu-item" @click="goToBuilder(row.id)">
                    <Pencil class="h-4 w-4 text-neutral-500" aria-hidden="true" />
                    {{ t("admin.payroll.structures.action.manage") }}
                  </button>
                </TableRowMenu>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <Pagination
        v-if="!loading && filteredEmployees.length > 0"
        v-model:page="currentPage"
        v-model:page-size="itemsPerPage"
        :total="filteredEmployees.length"
      />
    </section>

    <!-- Modale : détails rémunération -->
    <EmployeeCompensationDetailsModal
      v-model="detailOpen"
      :profile="detailProfile"
      :lines="detailLines"
      :kpis="detailKpis"
      :format-line-value="formatLineValue"
      :format-effective-period="formatEffectivePeriod"
      :type-label="typeLabel"
      @update:model-value="(v) => !v && closeDetail()"
      @add-component="addComponent"
    />
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from "vue";
import { useRouter } from "vue-router";
import { storeToRefs } from "pinia";
import { Eye, Info, ListFilter, Pencil, Plus, RotateCcw, Search } from "lucide-vue-next";
import { useI18n } from "../../i18n/index.js";
import PageHero from "../../components/common/PageHero.vue";
import Pagination from "../../components/common/Pagination.vue";
import SummaryBand from "../../components/common/SummaryBand.vue";
import TableRowMenu from "../../components/common/TableRowMenu.vue";
import {
  useSalaryStructureStore,
} from "./stores/salary-structure.store.js";
import { avatarColor } from "./utils/payroll-http.js";
import EmployeeAvatar from "../../components/common/EmployeeAvatar.vue";
import { useSalaryStructureDetail } from "./composables/useSalaryStructureDetail.js";
import EmployeeCompensationDetailsModal from "./components/EmployeeCompensationDetailsModal.vue";

const router = useRouter();
const { t } = useI18n();
const salaryStore = useSalaryStructureStore();
const { employees, departmentOptions, loading, error } = storeToRefs(salaryStore);

const departments = departmentOptions;

function formatMoney(n, currency = "EUR") {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: currency || "EUR",
    minimumFractionDigits: 2,
  }).format(n);
}

function goToBuilder(employeeId) {
  closeMenus();
  router.push({
    name: "PayrollSalaryStructureBuilder",
    query: employeeId != null ? { employee: String(employeeId) } : {},
  });
}

const {
  open: detailOpen,
  profile: detailProfile,
  lines: detailLines,
  kpis: detailKpis,
  openDetail,
  closeDetail,
  addComponent,
  formatLineValue,
  formatEffectivePeriod,
  typeLabel,
} = useSalaryStructureDetail({
  onAddComponent: (employeeId) => goToBuilder(employeeId),
});

const filters = ref({
  status: "all",
  departmentId: "all",
  employeeQuery: "",
});

const tableSearch = ref("");
const currentPage = ref(1);
const itemsPerPage = ref(10);
const openMenuId = ref(null);

function openViewDetails(row) {
  closeMenus();
  openDetail(row);
}

watch(tableSearch, () => {
  currentPage.value = 1;
});

const kpi = computed(() => {
  const list = employees.value;
  const complete = list.filter((e) => e.structureStatus === "complete").length;
  // « Salaire de base manquant » : tout le monde sans rémunération complète
  // (incomplète démarrée + non configuré / aucun composant)
  const incomplete = list.filter(
    (e) =>
      e.structureStatus === "incomplete" || e.structureStatus === "none"
  ).length;
  const notConfigured = list.filter((e) => e.structureStatus === "none").length;
  const withBase = list.filter((e) => e.baseSalary != null && e.baseSalary > 0);
  const averagesByCurrency = [...withBase.reduce((groups, employee) => {
    const currency = employee.currency || "EUR";
    const group = groups.get(currency) || { total: 0, count: 0 };
    group.total += employee.baseSalary;
    group.count += 1;
    groups.set(currency, group);
    return groups;
  }, new Map())];
  return {
    complete,
    incomplete,
    notConfigured,
    avgBaseFormatted: averagesByCurrency.length
      ? averagesByCurrency.map(([currency, group]) => formatMoney(group.total / group.count, currency)).join(" · ")
      : formatMoney(0),
  };
});

const summaryItems = computed(() => [
  {
    key: "complete",
    label: t("admin.payroll.structures.kpi.complete"),
    hint: t("admin.payroll.structures.kpi.completeHint"),
    value: kpi.value.complete,
    dot: "bg-success-600",
  },
  {
    key: "incomplete",
    label: t("admin.payroll.structures.kpi.incomplete"),
    hint: t("admin.payroll.structures.kpi.incompleteHint"),
    value: kpi.value.incomplete,
    dot: "bg-warning-600",
  },
  {
    key: "notConfigured",
    label: t("admin.payroll.structures.kpi.notConfigured"),
    hint: t("admin.payroll.structures.kpi.notConfiguredHint"),
    value: kpi.value.notConfigured,
    dot: "bg-error-600",
  },
  {
    key: "avgSalary",
    label: t("admin.payroll.structures.kpi.avgSalary"),
    hint: t("admin.payroll.structures.kpi.avgSalaryHint"),
    value: kpi.value.avgBaseFormatted,
    dot: null,
  },
]);

const STATUS_BADGE = {
  complete: "badge-success",
  incomplete: "badge-warning",
  none: "badge-error",
};

function statusLabel(status) {
  if (status === "complete") return t("admin.payroll.structures.status.complete");
  if (status === "incomplete") return t("admin.payroll.structures.status.incomplete");
  return t("admin.payroll.structures.status.notConfigured");
}

const hasActiveFilters = computed(
  () =>
    Boolean(tableSearch.value.trim()) ||
    filters.value.status !== "all" ||
    filters.value.departmentId !== "all" ||
    Boolean(filters.value.employeeQuery.trim())
);

// Filtres principaux (statut / département / nom) → GET /employees côté backend.
// Recherche locale du tableau uniquement (affinage sans recharger).
const filteredEmployees = computed(() => {
  const q = tableSearch.value.trim().toLowerCase();
  if (!q) return employees.value;
  return employees.value.filter(
    (e) =>
      e.name.toLowerCase().includes(q) || e.empCode.toLowerCase().includes(q)
  );
});

const paginatedRows = computed(() => {
  const start = (currentPage.value - 1) * itemsPerPage.value;
  return filteredEmployees.value.slice(start, start + itemsPerPage.value);
});


function buildListFilters() {
  const f = filters.value;
  return {
    search: f.employeeQuery.trim() || undefined,
    department: f.departmentId !== "all" ? f.departmentId : undefined,
    structureStatus: f.status !== "all" ? f.status : undefined,
  };
}

async function applyFilters() {
  currentPage.value = 1;
  await salaryStore.fetchAll(buildListFilters());
}

async function resetFilters() {
  filters.value = { status: "all", departmentId: "all", employeeQuery: "" };
  tableSearch.value = "";
  currentPage.value = 1;
  await salaryStore.fetchAll({ refreshDepartments: true });
}

function toggleMenu(id) {
  openMenuId.value = openMenuId.value === id ? null : id;
}

function closeMenus() {
  openMenuId.value = null;
}

function onDocClick() {
  closeMenus();
}

onMounted(async () => {
  document.addEventListener("click", onDocClick);
  await salaryStore.fetchAll();
});
onUnmounted(() => document.removeEventListener("click", onDocClick));
</script>
