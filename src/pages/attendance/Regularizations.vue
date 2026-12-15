<template>
  <div class="mx-auto w-full min-w-0 max-w-[1400px] px-4 py-5 sm:px-6">
    <PageHero
      :title="t('admin.attendance.regularizations.title')"
      :breadcrumbs="[{ label: t('admin.attendance.breadcrumb'), to: '/attendance' }, { label: t('admin.attendance.regularizations.title') }]"
    >
      <template #actions>
        <button type="button" class="btn-primary" :disabled="loading" @click="openCreateModal">
          <Plus class="h-4 w-4" aria-hidden="true" />
          {{ t("admin.attendance.regularizations.create") }}
        </button>
      </template>
    </PageHero>

    <div
      v-if="error"
      class="mb-4 rounded-md border border-error-200 bg-error-50 px-3 py-2.5 text-sm text-error-700"
    >
      {{ error }}
    </div>

    <SummaryBand :items="summaryItems" :loading="loading" />

    <CollapsibleFilters class="mb-4">
    <section class="panel px-4 py-3" :aria-label="t('common.filters')">
      <div class="space-y-3">
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label for="reg-filter-from" class="label-base">{{ t("admin.attendance.regularizations.fromDate") }}</label>
            <input
              id="reg-filter-from"
              v-model="filters.from"
              type="date"
              class="input-base"
            />
          </div>
          <div>
            <label for="reg-filter-to" class="label-base">{{ t("admin.attendance.regularizations.toDate") }}</label>
            <input
              id="reg-filter-to"
              v-model="filters.to"
              type="date"
              class="input-base"
            />
          </div>
          <div>
            <label for="reg-filter-status" class="label-base">{{ t("common.status") }}</label>
            <select id="reg-filter-status" v-model="filters.status" class="input-base">
              <option value="">{{ t("admin.attendance.regularizations.allStatus") }}</option>
              <option value="pending">{{ t("admin.attendance.regularizations.status.pending") }}</option>
              <option value="approved">{{ t("admin.attendance.regularizations.status.approved") }}</option>
              <option value="rejected">{{ t("admin.attendance.regularizations.status.rejected") }}</option>
            </select>
          </div>
          <div>
            <label for="reg-filter-type" class="label-base">{{ t("common.type") }}</label>
            <select id="reg-filter-type" v-model="filters.type" class="input-base">
              <option value="">{{ t("admin.attendance.regularizations.allTypes") }}</option>
              <option v-for="opt in typeOptions" :key="opt.value" :value="opt.value">
                {{ opt.label }}
              </option>
            </select>
          </div>
        </div>
        <div>
          <label for="reg-filter-employee" class="label-base">{{ t("common.employee") }}</label>
          <select id="reg-filter-employee" v-model="filters.employeeId" class="input-base max-w-2xl">
            <option value="">{{ t("admin.attendance.reports.allEmployees") }}</option>
            <option v-for="e in employeesList" :key="e.id" :value="String(e.id)">
              {{ e.name }}
            </option>
          </select>
        </div>
        <div class="flex flex-wrap items-center gap-2 pt-1">
          <button type="button" class="btn-outline" :disabled="loading" @click="applyFilters">
            <ListFilter class="h-4 w-4" aria-hidden="true" />
            {{ t("common.applyFilters") }}
          </button>
          <button type="button" class="btn-ghost" :disabled="loading" @click="resetFilters">
            <RotateCcw class="h-4 w-4" aria-hidden="true" />
            {{ t("common.resetFilters") }}
          </button>
        </div>
      </div>
    </section>
    </CollapsibleFilters>

    <ListingTableShell
      search-id="list-search"
      :search-placeholder="t('common.search')"
      add-button-label=""
      :title="t('admin.attendance.regularizations.listTitle')"
      :total="filteredRows.length"
      :range-from="filteredRows.length ? start + 1 : 0"
      :range-to="end"
      :current-page="currentPage"
      :page-count="totalPages"
      :page-size="pageSize"
      :search-query="searchQuery"
      :page-size-options="[10, 25, 50, 100]"
      @update:current-page="currentPage = $event"
      @update:page-size="pageSize = $event"
      @update:search-query="searchQuery = $event"
    >
          <thead>
            <tr>
              <th>{{ t("admin.attendance.col.id") }}</th>
              <th>{{ t("common.employee") }}</th>
              <th>{{ t("common.department") }}</th>
              <th>{{ t("admin.attendance.regularizations.col.requestDate") }}</th>
              <th>{{ t("admin.attendance.regularizations.col.attendanceDate") }}</th>
              <th>{{ t("common.type") }}</th>
              <th>{{ t("common.status") }}</th>
              <th>{{ t("admin.attendance.regularizations.col.manager") }}</th>
              <th class="w-20 text-right">{{ t("common.actions") }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading">
              <td colspan="9" class="!py-12 text-center text-neutral-500">
                <span class="inline-flex items-center gap-2">
                  <span
                    class="inline-block h-4 w-4 animate-spin rounded-full border-2 border-neutral-200 border-t-secondary-500"
                    aria-hidden="true"
                  />
                  {{ t("common.loading") }}
                </span>
              </td>
            </tr>
            <template v-else>
              <tr
                v-for="row in paginatedRows"
                :key="row.id"
              >
                <td class="text-neutral-500 tabular-nums">{{ row.id }}</td>
                <td class="text-neutral-900">{{ row.employeeName }}</td>
                <td class="text-neutral-600">{{ row.department }}</td>
                <td class="whitespace-nowrap tabular-nums text-neutral-700">{{ row.requestDate }}</td>
                <td class="whitespace-nowrap tabular-nums text-neutral-700">{{ row.attendanceDate }}</td>
                <td>
                  <span class="text-xs text-neutral-800">{{ typeLabel(row.type) }}</span>
                </td>
                <td>
                  <span
                    class="inline-flex px-2 py-0.5 rounded text-xs font-medium"
                    :class="statusClass(row.status)"
                  >
                    {{ statusLabel(row.status) }}
                  </span>
                </td>
                <td class="text-neutral-600">{{ row.manager }}</td>
                <td class="text-right" @click.stop>
                  <TableRowMenu
                  :open="openMenuId === row.id"
                  :aria-label="t('admin.org.actionsAria')"
                  @toggle="toggleMenu(row.id)"
                  @close="closeMenus"
                >
                      <button
                        v-if="row.status === 'pending'"
                        type="button"
                        role="menuitem"
                        class="menu-item text-success-700 hover:bg-success-50 hover:text-success-700"
                        @click="requestApprove(row)"
                      >
                        {{ t("common.approve") }}
                      </button>
                      <button
                        v-if="row.status === 'pending'"
                        type="button"
                        role="menuitem"
                        class="menu-item text-warning-700 hover:bg-warning-50 hover:text-warning-700"
                        @click="requestReject(row)"
                      >
                        {{ t("common.reject") }}
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        class="menu-item text-error-700 hover:bg-error-50 hover:text-error-700"
                        @click="requestDelete(row)"
                      >
                        {{ t("common.delete") }}
                      </button>
                    </TableRowMenu>
                </td>
              </tr>
              <tr v-if="!paginatedRows.length">
                <td colspan="9" class="!py-12 text-center text-neutral-500">
                  {{ t("admin.attendance.regularizations.empty") }}
                </td>
              </tr>
            </template>
          </tbody>
    </ListingTableShell>

    <Teleport to="body">
      <div
        v-if="createModalOpen"
        class="fixed inset-0 z-[60] flex items-start justify-center overflow-y-auto bg-black/50 p-3 sm:items-center sm:p-6"
        @click.self="closeCreateModal"
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-regularization-title"
          class="my-auto flex max-h-[calc(100vh-1.5rem)] w-full max-w-3xl flex-col overflow-hidden sm:max-h-[calc(100vh-3rem)] rounded-lg border border-neutral-200 bg-surface shadow-xl"
          @click.stop
        >
          <div class="flex shrink-0 items-center justify-between gap-3 border-b border-neutral-200 px-5 py-3.5">
            <h3 id="create-regularization-title" class="text-base font-semibold text-neutral-900">
              {{ t("admin.attendance.regularizations.modalAdd") }}
            </h3>
            <button
              type="button"
              class="btn-icon"
              :aria-label="t('common.close')"
              :disabled="saving"
              @click="closeCreateModal"
            >
              <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <form id="create-regularization-form" class="min-h-0 space-y-5 overflow-y-auto px-5 py-4" @submit.prevent="submitCreateRequest">
            <div class="grid gap-5 sm:grid-cols-2">
              <div>
                <label class="label-base">
                  {{ t("common.employee") }} <span class="text-error-600">*</span>
                </label>
                <select
                  v-model="createForm.employeeId"
                  class="input-base"
                  :class="{ 'ring-1 ring-error-500': createErrors.employeeId }"
                >
                  <option value="">{{ t("admin.attendance.regularizations.selectEmployee") }}</option>
                  <option v-for="e in employeesList" :key="e.id" :value="String(e.id)">
                    {{ e.name }}
                  </option>
                </select>
                <p v-if="createErrors.employeeId" class="mt-1 text-xs text-error-600">{{ createErrors.employeeId }}</p>
              </div>

              <div>
                <label class="label-base">
                  {{ t("common.date") }} <span class="text-error-600">*</span>
                </label>
                <input
                  v-model="createForm.date"
                  type="date"
                  class="input-base"
                  :class="{ 'ring-1 ring-error-500': createErrors.date }"
                />
                <p v-if="createErrors.date" class="mt-1 text-xs text-error-600">{{ createErrors.date }}</p>
              </div>
            </div>

            <div>
              <label class="label-base">
                {{ t("common.type") }} <span class="text-error-600">*</span>
              </label>
              <div class="relative">
                <select
                  v-model="createForm.type"
                  class="input-base appearance-none pr-9"
                  :class="{ 'ring-1 ring-error-500': createErrors.type }"
                >
                  <option value="">{{ t("admin.attendance.regularizations.selectType") }}</option>
                  <option v-for="opt in typeOptions" :key="opt.value" :value="opt.value">
                    {{ opt.label }}
                  </option>
                </select>
                <svg
                  class="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </div>
              <p v-if="createErrors.type" class="text-xs text-error-600 mt-0.5">{{ createErrors.type }}</p>
            </div>

            <div class="grid gap-5 sm:grid-cols-2">
              <div>
                <label class="label-base">
                  {{ t("admin.attendance.regularizations.checkIn") }}
                </label>
                <div class="relative">
                  <input
                    v-model="createForm.checkIn"
                    type="time"
                    step="60"
                    class="input-base pr-9"
                  />
                  <svg
                    class="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                      d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                </div>
              </div>

              <div>
                <label class="label-base">
                  {{ t("admin.attendance.regularizations.checkOut") }}
                </label>
                <div class="relative">
                  <input
                    v-model="createForm.checkOut"
                    type="time"
                    step="60"
                    class="input-base pr-9"
                  />
                  <svg
                    class="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                      d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                </div>
              </div>
            </div>

            <div>
              <label class="label-base">
                {{ t("common.reason") }} <span class="text-error-600">*</span>
              </label>
              <textarea
                v-model="createForm.reason"
                maxlength="1000"
                rows="4"
                class="input-base resize-y placeholder:text-neutral-400"
                :class="{ 'ring-1 ring-error-500': createErrors.reason }"
                :placeholder="t('admin.attendance.regularizations.reasonPlaceholder')"
              />
              <div class="mt-1 flex items-center justify-between gap-3">
                <p v-if="createErrors.reason" class="text-xs text-error-600">{{ createErrors.reason }}</p>
                <p v-else class="text-xs text-neutral-500">{{ t("admin.attendance.regularizations.maxChars") }}</p>
                <span class="shrink-0 text-xs tabular-nums text-neutral-400">{{ createForm.reason.length }}/1000</span>
              </div>
            </div>

            <div>
              <label class="label-base">{{ t("admin.attendance.regularizations.attachments") }}</label>
              <div
                class="flex min-h-12 items-center overflow-hidden rounded-lg border border-neutral-200 bg-neutral-50/70 px-2 py-2"
              >
                <label
                  class="shrink-0 cursor-pointer rounded-lg border border-neutral-200 bg-white px-3.5 py-2 text-sm font-semibold text-neutral-700 shadow-sm transition hover:border-primary-200 hover:bg-primary-50"
                >
                  {{ t("admin.attendance.regularizations.chooseFiles") }}
                  <input
                    :key="fileInputKey"
                    type="file"
                    class="sr-only"
                    accept=".pdf,.jpg,.jpeg,.png,image/jpeg,image/png,application/pdf"
                    multiple
                    @change="onAttachmentChange"
                  />
                </label>
                <span class="min-w-0 truncate px-2 text-sm text-neutral-500">
                  {{ attachmentLabel }}
                </span>
              </div>
              <p v-if="createErrors.files" class="text-xs text-error-600 mt-0.5">{{ createErrors.files }}</p>
              <p class="mt-2 text-xs leading-relaxed text-neutral-500">
                {{ t("admin.attendance.regularizations.filesHint") }}
              </p>
            </div>
          </form>

          <div class="flex shrink-0 flex-wrap justify-end gap-2 border-t border-neutral-200 bg-neutral-50 px-5 py-3">
            <button
              type="submit"
              class="btn-primary"
              form="create-regularization-form"
              :disabled="saving"
            >
              <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 12h14m-7-7l7 7-7 7" />
              </svg>
              {{ saving ? t("common.submitting") : t("admin.attendance.regularizations.submit") }}
            </button>
            <button
              type="button"
              class="btn-outline"
              :disabled="saving"
              @click="closeCreateModal"
            >
              <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
              {{ t("common.cancel") }}
            </button>
          </div>
        </div>
      </div>
    </Teleport>

    <ConfirmDialog
      v-model="confirmOpen"
      :title="confirmState.title"
      :message="confirmState.message"
      :confirm-text="confirmState.confirmText"
      :cancel-text="t('common.cancel')"
      :loading-text="confirmState.loadingText"
      :variant="confirmState.variant"
      :busy="confirmBusy"
      :close-on-backdrop="!confirmBusy"
      @confirm="confirmAction"
      @cancel="cancelConfirm"
    />
  </div>
</template>

<script setup>
import CollapsibleFilters from "../../components/common/CollapsibleFilters.vue";
import { h, computed, onMounted, onUnmounted } from "vue";
import ConfirmDialog from "../../components/common/ConfirmDialog.vue";
import { useI18n } from "../../i18n/index.js";
import { ListFilter, Plus, RotateCcw } from "lucide-vue-next";
import SummaryBand from "../../components/common/SummaryBand.vue";
import PageHero from "../../components/common/PageHero.vue";
import TableRowMenu from "../../components/common/TableRowMenu.vue";
import ListingTableShell from "../../components/leave-management/ListingTableShell.vue";
import { useRegularizations } from "./composables/useRegularizations.js";

const { t } = useI18n();

const IconDoc = () =>
  h(
    "svg",
    { class: "w-5 h-5", fill: "none", stroke: "currentColor", viewBox: "0 0 24 24" },
    [
      h("path", {
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
        "stroke-width": "2",
        d: "M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z",
      }),
    ]
  );
const IconClock = () =>
  h(
    "svg",
    { class: "w-5 h-5", fill: "none", stroke: "currentColor", viewBox: "0 0 24 24" },
    [
      h("path", {
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
        "stroke-width": "2",
        d: "M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z",
      }),
    ]
  );
const IconCheck = () =>
  h(
    "svg",
    { class: "w-5 h-5", fill: "none", stroke: "currentColor", viewBox: "0 0 24 24" },
    [
      h("path", {
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
        "stroke-width": "2",
        d: "M5 13l4 4L19 7",
      }),
    ]
  );
const IconX = () =>
  h(
    "svg",
    { class: "w-5 h-5", fill: "none", stroke: "currentColor", viewBox: "0 0 24 24" },
    [
      h("path", {
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
        "stroke-width": "2",
        d: "M6 18L18 6M6 6l12 12",
      }),
    ]
  );

const {
  employeesList,
  typeOptions,
  typeLabel,
  loading,
  saving,
  confirmBusy,
  error,
  filters,
  searchQuery,
  pageSize,
  currentPage,
  openMenuId,
  createModalOpen,
  createForm,
  createErrors,
  fileInputKey,
  attachmentLabel,
  confirmOpen,
  confirmState,
  filteredRows,
  totalPages,
  start,
  end,
  paginatedRows,
  kpiCards,
  loadData,
  loadEmployees,
  loadTypes,
  applyFilters,
  resetFilters,
  toggleMenu,
  closeMenus,
  onAttachmentChange,
  openCreateModal,
  closeCreateModal,
  submitCreateRequest,
  requestApprove,
  requestReject,
  requestDelete,
  confirmAction,
  cancelConfirm,
} = useRegularizations();

const kpiDisplay = computed(() => [
  {
    key: "total",
    label: t("admin.attendance.regularizations.kpi.total"),
    value: kpiCards.value.total,
    icon: IconDoc,
    iconBg: "bg-secondary-50",
    iconText: "text-secondary-600",
  },
  {
    key: "pending",
    label: t("admin.attendance.regularizations.kpi.pending"),
    value: kpiCards.value.pending,
    icon: IconClock,
    iconBg: "bg-warning-100",
    iconText: "text-warning-600",
  },
  {
    key: "approved",
    label: t("admin.attendance.regularizations.kpi.approved"),
    value: kpiCards.value.approvedToday,
    icon: IconCheck,
    iconBg: "bg-success-100",
    iconText: "text-success-600",
  },
  {
    key: "rejected",
    label: t("admin.attendance.regularizations.kpi.rejected"),
    value: kpiCards.value.rejectedToday,
    icon: IconX,
    iconBg: "bg-error-50",
    iconText: "text-error-500",
  },
]);

const KPI_DOT = { pending: "bg-warning-600", approved: "bg-success-600", rejected: "bg-error-600" };

const summaryItems = computed(() =>
  kpiDisplay.value.map((kpi) => ({ key: kpi.key, label: kpi.label, value: kpi.value, dot: KPI_DOT[kpi.key] })),
);

function statusLabel(s) {
  return {
    pending: t("admin.attendance.regularizations.status.pending"),
    approved: t("admin.attendance.regularizations.status.approved"),
    rejected: t("admin.attendance.regularizations.status.rejected"),
  }[s] || s;
}
function statusClass(s) {
  if (s === "pending") return "bg-warning-100 text-warning-800";
  if (s === "approved") return "bg-success-100 text-success-800";
  if (s === "rejected") return "bg-error-100 text-error-800";
  return "bg-neutral-100 text-neutral-600";
}

onMounted(() => {
  loadEmployees();
  loadTypes();
  loadData();
  document.addEventListener("click", closeMenus);
});

onUnmounted(() => {
  document.removeEventListener("click", closeMenus);
});
</script>
