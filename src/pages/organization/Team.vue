<template>
  <div class="mx-auto w-full min-w-0 max-w-[1400px] px-4 py-5 sm:px-6">
    <PageHero :title="t('admin.org.teams.title')" :breadcrumbs="[{ label: t('admin.org.teams.title') }]">
      <template #actions>
        <button type="button" class="btn-primary" :disabled="loading" @click="openAddTeam">
          <Plus class="h-4 w-4" aria-hidden="true" />
          {{ t("admin.org.teams.add") }}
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
      :search-placeholder="t('admin.org.teams.searchPlaceholder')"
      add-button-label=""
      :total="filteredTeams.length"
      :range-from="filteredTeams.length ? startIndex + 1 : 0"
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
              <th>{{ t("common.description") }}</th>
              <th>{{ t("common.status") }}</th>
              <th class="w-24 text-right">{{ t("common.actions") }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading">
              <td colspan="6" class="!py-12 text-center text-neutral-500">
                {{ t("common.loading") }}
              </td>
            </tr>
            <template v-else>
              <tr
                v-for="team in paginatedTeams"
                :key="team.id"
              >
              <td class="text-neutral-700">{{ team.id }}</td>
              <td class="text-neutral-900">{{ team.name }}</td>
              <td class="text-neutral-700">{{ team.code }}</td>
              <td class="text-neutral-500">
                {{ team.description || t("common.notApplicable") }}
              </td>
              <td>
                <span
                  class="badge"
                  :class="
                    team.active
                      ? 'bg-success-50 text-success-700'
                      : 'bg-neutral-100 text-neutral-600'
                  "
                >
                  {{ team.active ? t("common.active") : t("common.inactive") }}
                </span>
              </td>
              <td class="text-right">
                <TableRowMenu
                  :open="openMenuId === team.id"
                  :aria-label="t('admin.org.actionsAria')"
                  @toggle="toggleMenu(team.id)"
                  @close="closeMenus"
                >
                    <button
                      type="button"
                      role="menuitem"
                      class="menu-item"
                      @click="editTeam(team)"
                    >
                      {{ t("common.edit") }}
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      class="menu-item"
                      @click="toggleActive(team)"
                    >
                      {{ team.active ? t("common.deactivate") : t("common.activate") }}
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      class="menu-item text-error-600 hover:bg-error-50 hover:text-error-700"
                      @click="removeTeam(team.id)"
                    >
                      {{ t("common.delete") }}
                    </button>
                  </TableRowMenu>
              </td>
            </tr>
            <tr v-if="!paginatedTeams.length">
              <td colspan="6" class="!py-12 text-center text-neutral-500">
                {{ t("admin.org.teams.empty") }}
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
            {{ editingId ? t("admin.org.teams.modalEdit") : t("admin.org.teams.modalAdd") }}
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
            <label class="label-base">{{ t("common.name") }}</label>
            <input
              v-model="form.name"
              type="text"
              class="input-base"
              :placeholder="t('admin.org.teams.namePlaceholder')"
            />
          </div>
          <div>
            <label class="label-base">{{ t("common.code") }}</label>
            <input
              v-model="form.code"
              type="text"
              class="input-base"
              placeholder="TM-005"
            />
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
  </div>
</template>

<script setup>
import { onMounted, onUnmounted } from "vue";
import { useTeams } from "./composables/useTeams.js";
import { useI18n } from "../../i18n/index.js";
import { Plus } from "lucide-vue-next";
import PageHero from "../../components/common/PageHero.vue";
import TableRowMenu from "../../components/common/TableRowMenu.vue";
import ListingTableShell from "../../components/leave-management/ListingTableShell.vue";

const { t } = useI18n();

const {
  loading,
  saving,
  error,
  searchQuery,
  pageSize,
  currentPage,
  openMenuId,
  modalOpen,
  editingId,
  form,
  filteredTeams,
  totalPages,
  startIndex,
  endIndex,
  paginatedTeams,
  loadTeams,
  toggleMenu,
  closeMenus,
  openAddTeam,
  editTeam,
  closeModal,
  submitForm,
  toggleActive,
  removeTeam,
} = useTeams();

onMounted(() => {
  loadTeams();
  document.addEventListener("click", closeMenus);
});

onUnmounted(() => {
  document.removeEventListener("click", closeMenus);
});
</script>
