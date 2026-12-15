<template>
  <div class="mx-auto w-full min-w-0 max-w-[1400px] px-4 py-5 sm:px-6">
    <PageHero :title="t('admin.org.designations.title')" :breadcrumbs="[{ label: t('admin.org.designations.title') }]">
      <template #actions>
        <button type="button" class="btn-primary" :disabled="loading" @click="openAddDesignation">
          <Plus class="h-4 w-4" aria-hidden="true" />
          {{ t("admin.org.designations.add") }}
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
      search-id="org-search"
      :search-placeholder="t('admin.org.designations.searchPlaceholder')"
      add-button-label=""
      :total="filteredDesignations.length"
      :range-from="filteredDesignations.length ? startIndex + 1 : 0"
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
              <th class="w-16">ID</th>
              <th>{{ t("common.name") }}</th>
              <th>{{ t("common.code") }}</th>
              <th>{{ t("admin.org.designations.department") }}</th>
              <th>{{ t("common.description") }}</th>
              <th>{{ t("common.status") }}</th>
              <th class="w-24 text-right">{{ t("common.actions") }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading">
              <td colspan="7" class="!py-12 text-center text-neutral-500">
                {{ t("common.loading") }}
              </td>
            </tr>
            <template v-else>
              <tr
                v-for="desig in paginatedDesignations"
                :key="desig.id"
              >
                <td class="text-neutral-700">{{ desig.id }}</td>
                <td class="text-neutral-900">{{ desig.name }}</td>
                <td class="text-neutral-700">{{ desig.code }}</td>
                <td class="text-neutral-700">
                  {{ departmentNameFor(desig) }}
                </td>
                <td class="text-neutral-500">
                  {{ desig.description || t("common.notApplicable") }}
                </td>
                <td>
                  <span
                    class="badge"
                    :class="
                      desig.active
                        ? 'bg-success-50 text-success-700'
                        : 'bg-neutral-100 text-neutral-600'
                    "
                  >
                    {{ desig.active ? t("common.active") : t("common.inactive") }}
                  </span>
                </td>
                <td class="text-right">
                  <TableRowMenu
                  :open="openMenuId === desig.id"
                  :aria-label="t('admin.org.actionsAria')"
                  @toggle="toggleMenu(desig.id)"
                  @close="closeMenus"
                >
                      <button
                        type="button"
                        role="menuitem"
                        class="menu-item"
                        @click="editDesignation(desig)"
                      >
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path
                            stroke-linecap="round"
                            stroke-linejoin="round"
                            stroke-width="2"
                            d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                          />
                        </svg>
                        {{ t("common.edit") }}
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        class="menu-item"
                        @click="toggleActive(desig)"
                      >
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path
                            stroke-linecap="round"
                            stroke-linejoin="round"
                            stroke-width="2"
                            d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                          />
                        </svg>
                        {{ desig.active ? t("common.deactivate") : t("common.activate") }}
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        class="menu-item text-error-600 hover:bg-error-50 hover:text-error-700"
                        @click="requestDelete(desig)"
                      >
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path
                            stroke-linecap="round"
                            stroke-linejoin="round"
                            stroke-width="2"
                            d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                          />
                        </svg>
                        {{ t("common.delete") }}
                      </button>
                    </TableRowMenu>
                </td>
              </tr>
              <tr v-if="!paginatedDesignations.length">
                <td colspan="7" class="!py-12 text-center text-neutral-500">
                  {{ t("admin.org.designations.empty") }}
                </td>
              </tr>
            </template>
          </tbody>
    </ListingTableShell>

    <div
      v-if="modalOpen"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      @click.self="closeModal"
    >
      <div class="w-full max-w-md rounded-lg border border-neutral-200 bg-surface shadow-xl">
        <div class="flex items-center justify-between px-6 py-4 border-b border-neutral-100">
          <h3 class="text-base font-semibold text-neutral-900">
            {{ editingId ? t("admin.org.designations.modalEdit") : t("admin.org.designations.modalAdd") }}
          </h3>
          <button
            type="button"
            class="btn-icon text-xl leading-none"
            @click="closeModal"
          >
            ×
          </button>
        </div>
        <div class="px-6 py-5 space-y-4">
          <div>
            <label class="label-base">
              {{ t("common.name") }} <span class="text-error-600">*</span>
            </label>
            <input
              v-model="form.name"
              type="text"
              class="input-base"
              :placeholder="t('admin.org.designations.namePlaceholder')"
            />
          </div>
          <div>
            <label class="label-base">{{ t("common.code") }}</label>
            <input
              v-model="form.code"
              type="text"
              class="input-base"
              placeholder="DES-024"
            />
          </div>
          <div>
            <label class="label-base">
              {{ t("admin.org.designations.department") }}
            </label>
            <select v-model="form.departmentId" class="input-base">
              <option :value="null">{{ t("admin.org.designations.selectDepartment") }}</option>
              <option v-for="d in departments" :key="d.id" :value="d.id">
                {{ d.name }}
              </option>
            </select>
          </div>
          <div>
            <label class="label-base">{{ t("common.description") }}</label>
            <textarea
              v-model="form.description"
              rows="3"
              class="input-base"
              :placeholder="t('common.optional')"
            ></textarea>
          </div>
          <label class="inline-flex items-center gap-2 text-sm text-neutral-700">
            <input v-model="form.active" type="checkbox" class="rounded border-neutral-300" />
            {{ t("common.active") }}
          </label>
        </div>
        <div class="flex justify-end gap-2 px-6 py-4 border-t border-neutral-100">
          <button type="button" class="btn-outline" :disabled="saving" @click="closeModal">
            {{ t("common.cancel") }}
          </button>
          <button type="button" class="btn-secondary" :disabled="saving" @click="submitForm">
            {{ saving ? t("common.saving") : editingId ? t("common.update") : t("common.create") }}
          </button>
        </div>
      </div>
    </div>

    <ConfirmDialog
      v-model="deleteOpen"
      :title="t('admin.org.designations.deleteTitle')"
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
import { onMounted, onUnmounted } from "vue";
import ConfirmDialog from "../../components/common/ConfirmDialog.vue";
import { useDesignations } from "./composables/useDesignations.js";
import { useI18n } from "../../i18n/index.js";
import { Plus } from "lucide-vue-next";
import PageHero from "../../components/common/PageHero.vue";
import TableRowMenu from "../../components/common/TableRowMenu.vue";
import ListingTableShell from "../../components/leave-management/ListingTableShell.vue";

const { t } = useI18n();

const {
  departments,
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
  filteredDesignations,
  totalPages,
  startIndex,
  endIndex,
  paginatedDesignations,
  departmentNameFor,
  loadData,
  toggleMenu,
  closeMenus,
  openAddDesignation,
  editDesignation,
  closeModal,
  submitForm,
  toggleActive,
  requestDelete,
  confirmDelete,
  cancelDelete,
} = useDesignations();

onMounted(() => {
  loadData();
  document.addEventListener("click", closeMenus);
});

onUnmounted(() => {
  document.removeEventListener("click", closeMenus);
});
</script>
