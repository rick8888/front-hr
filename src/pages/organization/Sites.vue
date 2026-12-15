<template>
  <div class="mx-auto w-full min-w-0 max-w-[1400px] px-4 py-5 sm:px-6">
    <PageHero :title="t('admin.org.sites.title')" :breadcrumbs="[{ label: t('admin.org.sites.title') }]">
      <template #actions>
        <button type="button" class="btn-primary" :disabled="loading" @click="openAddSite">
          <Plus class="h-4 w-4" aria-hidden="true" />
          {{ t("admin.org.sites.add") }}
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
      :search-placeholder="t('admin.org.sites.searchPlaceholder')"
      add-button-label=""
      :total="filteredSites.length"
      :range-from="filteredSites.length ? startIndex + 1 : 0"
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
              <th>{{ t("common.city") }}</th>
              <th>{{ t("common.country") }}</th>
              <th>{{ t("common.address") }}</th>
              <th>{{ t("common.status") }}</th>
              <th class="w-24 text-right">{{ t("common.actions") }}</th>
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
                v-for="site in paginatedSites"
                :key="site.id"
              >
                <td class="text-neutral-700">{{ site.id }}</td>
                <td class="text-neutral-900">{{ site.name }}</td>
                <td class="text-neutral-700">{{ site.code }}</td>
                <td class="text-neutral-700">{{ site.city || "—" }}</td>
                <td class="text-neutral-700">{{ site.country || "—" }}</td>
                <td class="text-neutral-500 max-w-xs truncate" :title="site.address">
                  {{ site.address || t("common.notApplicable") }}
                </td>
                <td>
                  <span
                    class="badge"
                    :class="
                      site.active
                        ? 'bg-success-50 text-success-700'
                        : 'bg-neutral-100 text-neutral-600'
                    "
                  >
                    {{ site.active ? t("common.active") : t("common.inactive") }}
                  </span>
                </td>
                <td class="text-right">
                  <TableRowMenu
                  :open="openMenuId === site.id"
                  :aria-label="t('admin.org.actionsAria')"
                  @toggle="toggleMenu(site.id)"
                  @close="closeMenus"
                >
                      <button
                        type="button"
                        role="menuitem"
                        class="menu-item"
                        @click="editSite(site)"
                      >
                        {{ t("common.edit") }}
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        class="menu-item"
                        @click="toggleActive(site)"
                      >
                        {{ site.active ? t("common.deactivate") : t("common.activate") }}
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        class="menu-item text-error-600 hover:bg-error-50 hover:text-error-700"
                        @click="requestDelete(site)"
                      >
                        {{ t("common.delete") }}
                      </button>
                    </TableRowMenu>
                </td>
              </tr>
              <tr v-if="!paginatedSites.length">
                <td colspan="8" class="!py-12 text-center text-neutral-500">
                  {{ t("admin.org.sites.empty") }}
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
      <div class="w-full max-w-lg rounded-lg border border-neutral-200 bg-surface shadow-xl">
        <div class="flex items-center justify-between px-6 py-4 border-b border-neutral-100">
          <h3 class="text-base font-semibold text-neutral-900">
            {{ editingId ? t("admin.org.sites.modalEdit") : t("admin.org.sites.modalAdd") }}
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
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="label-base">
                {{ t("common.name") }} <span class="text-error-600">*</span>
              </label>
              <input
                v-model="form.name"
                type="text"
                class="input-base"
                :placeholder="t('admin.org.sites.namePlaceholder')"
              />
            </div>
            <div>
              <label class="label-base">{{ t("common.code") }}</label>
              <input
                v-model="form.code"
                type="text"
                class="input-base"
                placeholder="SITE-005"
              />
            </div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="label-base">{{ t("common.city") }}</label>
              <input
                v-model="form.city"
                type="text"
                class="input-base"
                placeholder="Casablanca"
              />
            </div>
            <div>
              <label class="label-base">{{ t("common.country") }}</label>
              <select v-model="form.countryId" class="input-base">
                <option :value="null">{{ t("admin.org.sites.selectCountry") }}</option>
                <option v-for="c in countries" :key="c.id" :value="c.id">
                  {{ c.name }}
                </option>
              </select>
            </div>
          </div>
          <div>
            <label class="label-base">{{ t("common.address") }}</label>
            <textarea
              v-model="form.address"
              rows="2"
              class="input-base"
              :placeholder="t('admin.org.sites.addressPlaceholder')"
            ></textarea>
          </div>
          <div>
            <label class="label-base">{{ t("common.description") }}</label>
            <textarea
              v-model="form.description"
              rows="2"
              class="input-base"
              :placeholder="t('common.optional')"
            ></textarea>
          </div>
          <fieldset class="rounded-lg border border-neutral-200 p-3">
            <legend class="px-1 text-sm font-medium text-neutral-700">{{ t("admin.org.sites.geofence.title") }}</legend>
            <p class="mb-2 text-xs text-neutral-500">{{ t("admin.org.sites.geofence.hint") }}</p>
            <div class="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <label class="text-xs text-neutral-600">
                {{ t("admin.org.sites.geofence.latitude") }}
                <input v-model="form.latitude" type="text" inputmode="decimal" class="input-base mt-1 text-sm" placeholder="-4.3217" />
              </label>
              <label class="text-xs text-neutral-600">
                {{ t("admin.org.sites.geofence.longitude") }}
                <input v-model="form.longitude" type="text" inputmode="decimal" class="input-base mt-1 text-sm" placeholder="15.3125" />
              </label>
              <label class="text-xs text-neutral-600">
                {{ t("admin.org.sites.geofence.radius") }}
                <input v-model="form.geofenceRadiusM" type="number" min="20" max="50000" class="input-base mt-1 text-sm" placeholder="200" />
              </label>
            </div>
            <button
              type="button"
              class="mt-2 text-xs font-semibold text-secondary-700 underline disabled:opacity-50"
              :disabled="locating"
              @click="useCurrentPosition"
            >
              {{ locating ? t("common.loading") : t("admin.org.sites.geofence.useMine") }}
            </button>
            <p v-if="locateError" class="mt-1 text-xs text-error-600">{{ locateError }}</p>
          </fieldset>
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
      :title="t('admin.org.sites.deleteTitle')"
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
import { onMounted, onUnmounted, ref } from "vue";
import ConfirmDialog from "../../components/common/ConfirmDialog.vue";
import { useSites } from "./composables/useSites.js";
import { useI18n } from "../../i18n/index.js";
import { Plus } from "lucide-vue-next";
import PageHero from "../../components/common/PageHero.vue";
import TableRowMenu from "../../components/common/TableRowMenu.vue";
import ListingTableShell from "../../components/leave-management/ListingTableShell.vue";
import { capturePosition } from "../../services/offline/geolocation.js";

const { t } = useI18n();

const {
  countries,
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
  filteredSites,
  totalPages,
  startIndex,
  endIndex,
  paginatedSites,
  loadData,
  toggleMenu,
  closeMenus,
  openAddSite,
  editSite,
  closeModal,
  submitForm,
  toggleActive,
  requestDelete,
  confirmDelete,
  cancelDelete,
} = useSites();

const locating = ref(false);
const locateError = ref("");

/** Remplit les coordonnées avec la position actuelle (sur place, au site). */
async function useCurrentPosition() {
  locating.value = true;
  locateError.value = "";
  const position = await capturePosition({ timeout: 15000, maximumAge: 0 });
  locating.value = false;
  if (position.gps_error) {
    locateError.value = t("admin.org.sites.geofence.locateError");
    return;
  }
  form.value.latitude = String(position.latitude);
  form.value.longitude = String(position.longitude);
  if (!form.value.geofenceRadiusM) form.value.geofenceRadiusM = "200";
}

onMounted(() => {
  loadData();
  document.addEventListener("click", closeMenus);
});

onUnmounted(() => {
  document.removeEventListener("click", closeMenus);
});
</script>
