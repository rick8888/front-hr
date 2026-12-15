<template>
  <div class="mx-auto w-full min-w-0 max-w-[1400px] px-4 py-5 sm:px-6">
    <PageHero
      :title="t('admin.attendance.shifts.title')"
      :breadcrumbs="[{ label: t('admin.attendance.breadcrumb'), to: '/attendance' }, { label: t('nav.attendance.shifts') }]"
    >
      <template #actions>
        <button v-if="canConfigureShifts" type="button" class="btn-primary" :disabled="loading" @click="openAdd">
          <Plus class="h-4 w-4" aria-hidden="true" />
          {{ t("admin.attendance.shifts.add") }}
        </button>
      </template>
    </PageHero>

    <div
      v-if="error"
      class="mb-4 rounded-md border border-error-200 bg-error-50 px-3 py-2.5 text-sm text-error-700"
    >
      {{ error }}
    </div>

    <ListingTableShell
      search-id="list-search"
      :search-placeholder="t('common.search')"
      add-button-label=""
      :title="t('admin.attendance.shifts.listTitle')"
      :total="filteredShifts.length"
      :range-from="filteredShifts.length ? startIndex + 1 : 0"
      :range-to="endIndex"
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
              <th class="w-14">ID</th>
              <th>{{ t("admin.attendance.shifts.col.name") }}</th>
              <th class="w-24">{{ t("common.code") }}</th>
              <th class="min-w-[120px]">{{ t("admin.attendance.shifts.col.timing") }}</th>
              <th>{{ t("admin.attendance.shifts.col.days") }}</th>
              <th class="min-w-[100px] max-w-[200px]">{{ t("admin.attendance.shifts.col.note") }}</th>
              <th class="w-24">{{ t("common.status") }}</th>
              <th v-if="canConfigureShifts" class="w-20 text-right">{{ t("common.actions") }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading">
              <td colspan="8" class="!py-12 text-center text-neutral-500">
                {{ t("common.loading") }}
              </td>
            </tr>
            <template v-else>
              <tr
                v-for="row in paginatedShifts"
                :key="row.id"
              >
                <td class="text-neutral-700">{{ row.id }}</td>
                <td>
                  <span class="font-semibold text-neutral-900">{{ row.name }}</span>
                </td>
                <td class="text-neutral-700 font-mono text-xs">{{ row.code }}</td>
                <td>
                  <div class="flex flex-col gap-1.5 text-neutral-800">
                    <div class="flex items-center gap-1.5 text-xs sm:text-sm">
                      <svg
                        class="w-3.5 h-3.5 text-neutral-400 flex-shrink-0"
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
                      {{ formatTime12(row.start) }}
                    </div>
                    <div class="flex items-center gap-1.5 text-xs sm:text-sm">
                      <svg
                        class="w-3.5 h-3.5 text-neutral-400 flex-shrink-0"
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
                      {{ formatTime12(row.end) }}
                    </div>
                  </div>
                </td>
                <td>
                  <div class="flex flex-wrap gap-1">
                    <span
                      v-for="d in row.days"
                      :key="d"
                      class="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium bg-success-50 text-success-600 border border-success-200/50"
                    >
                      {{ t(`admin.attendance.day.${d}`) }}
                    </span>
                  </div>
                </td>
                <td class="max-w-[220px]">
                  <p
                    v-if="row.note"
                    class="text-xs text-neutral-600 line-clamp-2"
                    :title="row.note"
                  >
                    {{ row.note }}
                  </p>
                  <span v-else class="text-xs text-neutral-400">—</span>
                </td>
                <td>
                  <span
                    class="badge"
                    :class="
                      row.active
                        ? 'bg-success-50 text-success-700'
                        : 'bg-neutral-100 text-neutral-600'
                    "
                  >
                    {{ row.active ? t("common.active") : t("common.inactive") }}
                  </span>
                </td>
                <td v-if="canConfigureShifts" class="text-right" @click.stop>
                  <TableRowMenu
                  :open="openMenuId === row.id"
                  :aria-label="t('admin.org.actionsAria')"
                  @toggle="toggleMenu(row.id)"
                  @close="closeMenus"
                >
                      <button
                        type="button"
                        role="menuitem"
                        class="menu-item"
                        @click="editRow(row)"
                      >
                        {{ t("common.edit") }}
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        class="menu-item text-error-600 hover:bg-error-50 hover:text-error-700"
                        @click="requestDelete(row)"
                      >
                        {{ t("common.delete") }}
                      </button>
                    </TableRowMenu>
                </td>
              </tr>
              <tr v-if="!paginatedShifts.length">
                <td colspan="8" class="!py-12 text-center text-neutral-500">
                  {{ t("admin.attendance.shifts.empty") }}
                </td>
              </tr>
            </template>
          </tbody>
    </ListingTableShell>

    <div
      v-if="modalOpen"
      class="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-3 sm:items-center sm:p-6"
      @click.self="closeModal"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="shift-modal-title"
        class="my-auto flex max-h-[calc(100vh-1.5rem)] w-full max-w-2xl flex-col overflow-hidden sm:max-h-[calc(100vh-3rem)] rounded-lg border border-neutral-200 bg-surface shadow-xl"
      >
        <div class="flex shrink-0 items-center justify-between gap-3 border-b border-neutral-200 px-5 py-3.5">
          <h3 id="shift-modal-title" class="text-base font-semibold text-neutral-900">
            {{ editingId ? t("admin.attendance.shifts.modalEdit") : t("admin.attendance.shifts.modalAdd") }}
          </h3>
          <button
            type="button"
            class="btn-icon"
            :aria-label="t('common.close')"
            :disabled="saving"
            @click="closeModal"
          >
            <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div class="min-h-0 space-y-5 overflow-y-auto px-5 py-4">
          <div class="grid gap-5 sm:grid-cols-2">
            <div>
            <label class="label-base">{{ t("admin.attendance.shifts.col.name") }}</label>
            <input
              v-model="form.name"
              type="text"
              class="input-base"
              :placeholder="t('admin.attendance.shifts.namePlaceholder')"
            />
          </div>
          <div>
            <label class="label-base">{{ t("common.code") }}</label>
            <input
              v-model="form.code"
              type="text"
              class="input-base font-mono uppercase"
              placeholder="SH-001"
            />
          </div>
          </div>

          <div class="grid gap-5 sm:grid-cols-2">
            <div>
              <label class="label-base">{{ t("admin.attendance.shifts.start") }}</label>
              <input v-model="form.start" type="time" class="input-base" step="60" />
            </div>
            <div>
              <label class="label-base">{{ t("admin.attendance.shifts.end") }}</label>
              <input v-model="form.end" type="time" class="input-base" step="60" />
            </div>
          </div>

          <div class="rounded-md border border-neutral-200 bg-neutral-50 p-4">
            <p class="mb-3 text-sm font-semibold text-neutral-700">{{ t("admin.attendance.shifts.col.days") }}</p>
            <div class="flex flex-wrap gap-2">
              <label
                v-for="d in ALL_DAYS"
                :key="d"
                class="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-white bg-white/80 px-3 py-2 text-sm font-medium text-neutral-700 shadow-sm transition hover:border-primary-200"
              >
                <input
                  type="checkbox"
                  class="h-4 w-4 rounded border-neutral-300 text-primary-600 focus:ring-primary-500"
                  :checked="isDaySelected(d)"
                  @change="toggleDay(d, $event.target.checked)"
                />
                {{ t(`admin.attendance.day.${d}`) }}
              </label>
            </div>
          </div>
          <div>
            <label class="label-base">
              {{ t("admin.attendance.shifts.noteOptional") }} <span class="text-neutral-400 font-normal">({{ t("common.optional") }})</span>
            </label>
            <textarea
              v-model="form.note"
              rows="3"
              class="input-base min-h-[4rem] resize-y placeholder:text-neutral-400"
              :placeholder="t('admin.attendance.shifts.notePlaceholder')"
            />
          </div>
          <label class="flex cursor-pointer items-center gap-3 rounded-md border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm font-semibold text-neutral-700 transition hover:border-primary-200">
            <input v-model="form.active" type="checkbox" class="h-4 w-4 rounded border-neutral-300 text-primary-600 focus:ring-primary-500" />
            {{ t("common.active") }}
          </label>
        </div>
        <div class="flex shrink-0 flex-wrap justify-end gap-2 border-t border-neutral-200 bg-neutral-50 px-5 py-3">
          <button type="button" class="btn-outline" :disabled="saving" @click="closeModal">
            {{ t("common.cancel") }}
          </button>
          <button type="button" class="btn-primary" :disabled="saving" @click="submitForm">
            {{ saving ? t("common.saving") : editingId ? t("common.update") : t("common.create") }}
          </button>
        </div>
      </div>
    </div>

    <ConfirmDialog
      v-model="deleteOpen"
      :title="t('admin.attendance.shifts.deleteTitle')"
      :message="deleteMessage"
      :confirm-text="t('common.delete')"
      :cancel-text="t('common.cancel')"
      :loading-text="t('common.deleting')"
      variant="danger"
      :busy="deleting"
      :close-on-backdrop="!deleting"
      @confirm="confirmDelete"
      @cancel="cancelDelete"
    />
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted } from "vue";
import ConfirmDialog from "../../components/common/ConfirmDialog.vue";
import { ALL_DAYS, useShifts } from "./composables/useShifts.js";
import { useI18n } from "../../i18n/index.js";
import { Plus } from "lucide-vue-next";
import PageHero from "../../components/common/PageHero.vue";
import TableRowMenu from "../../components/common/TableRowMenu.vue";
import ListingTableShell from "../../components/leave-management/ListingTableShell.vue";
import { useAuthStore } from "../../stores/authStore.js";

const { t } = useI18n();
const authStore = useAuthStore();
const canConfigureShifts = computed(() =>
  authStore.can("organization.manage", "settings.manage"),
);

const {
  loading,
  saving,
  deleting,
  error,
  searchQuery,
  pageSize,
  currentPage,
  openMenuId,
  modalOpen,
  editingId,
  form,
  deleteOpen,
  deleteMessage,
  filteredShifts,
  totalPages,
  startIndex,
  endIndex,
  paginatedShifts,
  loadShifts,
  isDaySelected,
  toggleDay,
  toggleMenu,
  closeMenus,
  openAdd,
  editRow,
  closeModal,
  submitForm,
  requestDelete,
  confirmDelete,
  cancelDelete,
  formatTime12,
} = useShifts();

onMounted(() => {
  loadShifts();
  document.addEventListener("click", closeMenus);
});

onUnmounted(() => {
  document.removeEventListener("click", closeMenus);
});
</script>
