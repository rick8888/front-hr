<template>
  <div class="mx-auto w-full min-w-0 max-w-[1400px] px-4 py-5 sm:px-6">
    <PageHero
      :title="t('admin.attendance.holidays.title')"
      :breadcrumbs="[{ label: t('nav.attendance.holidays') }]"
    >
      <template #actions>
        <button type="button" class="btn-primary" :disabled="loading" @click="openAddHoliday">
          <Plus class="h-4 w-4" aria-hidden="true" />
          {{ t("admin.attendance.holidays.add") }}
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
      :search-placeholder="t('admin.attendance.holidays.searchPlaceholder')"
      add-button-label=""
      :title="t('admin.attendance.holidays.listTitle')"
      :total="filteredHolidays.length"
      :range-from="filteredHolidays.length ? startIndex + 1 : 0"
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
              <th>{{ t("common.name") }}</th>
              <th class="min-w-[120px]">{{ t("common.date") }}</th>
              <th>{{ t("common.type") }}</th>
              <th>{{ t("admin.attendance.holidays.col.applicableTo") }}</th>
              <th>{{ t("admin.attendance.holidays.col.properties") }}</th>
              <th class="w-24">{{ t("common.status") }}</th>
              <th class="w-20 text-right">{{ t("common.actions") }}</th>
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
                v-for="row in paginatedHolidays"
                :key="row.id"
              >
                <td>
                  <span class="font-semibold text-neutral-900">{{ row.name }}</span>
                </td>
                <td>
                  <div class="font-semibold text-neutral-900 font-mono text-xs sm:text-sm">
                    {{ dateIso(row.date) }}
                  </div>
                  <div class="text-xs text-neutral-500 mt-0.5">
                    {{ dayName(row.date) }}
                  </div>
                </td>
                <td>
                  <span
                    :class="[
                      'inline-flex items-center px-2.5 py-0.5 rounded text-xs font-medium',
                      typeClass(row.type),
                    ]"
                  >
                    {{ typeLabel(row.type) }}
                  </span>
                </td>
                <td>
                  <span
                    v-if="row.applicableTo === 'all'"
                    class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-xs font-medium bg-success-50 text-success-700 border border-success-200/50"
                  >
                    <svg class="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                      <path
                        fill-rule="evenodd"
                        d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                        clip-rule="evenodd"
                      />
                    </svg>
                    {{ t("admin.attendance.holidays.applicableAll") }}
                  </span>
                  <span
                    v-else
                    class="inline-flex items-center px-2.5 py-0.5 rounded text-xs font-medium bg-info-100 text-info-700 border border-info-200/50"
                  >
                    {{
                      row.applicableTo === "department"
                        ? t("admin.attendance.holidays.applicableDept")
                        : t("admin.attendance.holidays.applicableLocations")
                    }}
                  </span>
                </td>
                <td>
                  <div class="flex items-center gap-1.5 flex-wrap">
                    <PropertyIcon
                      v-for="(p, i) in row.properties"
                      :key="i"
                      :kind="p"
                    />
                  </div>
                </td>
                <td>
                  <span
                    class="badge"
                    :class="
                      row.status === 'active'
                        ? 'bg-success-50 text-success-700'
                        : 'bg-neutral-100 text-neutral-600'
                    "
                  >
                    {{ row.status === "active" ? t("common.active") : t("common.inactive") }}
                  </span>
                </td>
                <td class="text-right" @click.stop>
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
                        @click="editHoliday(row)"
                      >
                        {{ t("common.edit") }}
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
              <tr v-if="!paginatedHolidays.length">
                <td colspan="7" class="!py-12 text-center text-neutral-500">
                  {{ t("admin.attendance.holidays.empty") }}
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
        :aria-labelledby="'holiday-modal-title'"
        class="my-auto flex max-h-[calc(100vh-1.5rem)] w-full max-w-5xl flex-col overflow-hidden sm:max-h-[calc(100vh-3rem)] rounded-lg border border-neutral-200 bg-surface shadow-xl"
        @click.stop
      >
        <div class="flex shrink-0 items-center justify-between gap-3 border-b border-neutral-200 px-5 py-3.5">
          <h2 id="holiday-modal-title" class="text-base font-semibold text-neutral-900">
            {{
              editingId
                ? t("admin.attendance.holidays.modalEdit")
                : t("admin.attendance.holidays.modalAdd")
            }}
          </h2>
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

        <div class="grid min-h-0 grid-cols-1 gap-x-8 gap-y-7 overflow-y-auto px-5 md:grid-cols-2 py-4">
          <section>
            <h3 class="mb-3 text-2xs font-semibold uppercase tracking-wide text-neutral-500">
              {{ t("admin.attendance.holidays.basicInfo") }}
            </h3>
            <div class="space-y-4">
              <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label class="label-base">
                    {{ t("admin.attendance.holidays.holidayName") }} <span class="text-error-600">*</span>
                  </label>
                  <input
                    v-model="form.name"
                    type="text"
                    class="input-base"
                    :class="{ 'ring-1 ring-error-500': formErrors.name }"
                    :placeholder="t('admin.attendance.holidays.namePlaceholder')"
                  />
                  <p v-if="formErrors.name" class="text-xs text-error-600 mt-0.5">{{ formErrors.name }}</p>
                </div>
                <div>
                  <label class="label-base">
                    {{ t("admin.attendance.holidays.holidayCode") }} <span class="text-error-600">*</span>
                  </label>
                  <input
                    v-model="form.code"
                    type="text"
                    class="input-base font-mono uppercase"
                    :class="{ 'ring-1 ring-error-500': formErrors.code }"
                    :placeholder="t('admin.attendance.holidays.codePlaceholder')"
                  />
                  <p class="mt-0.5 text-2xs text-neutral-500">{{ t("admin.attendance.holidays.codeHint") }}</p>
                  <p v-if="formErrors.code" class="text-xs text-error-600 mt-0.5">{{ formErrors.code }}</p>
                </div>
              </div>

              <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label class="label-base">
                    {{ t("common.date") }} <span class="text-error-600">*</span>
                  </label>
                  <input
                    v-model="form.date"
                    type="date"
                    class="input-base"
                    :class="{ 'ring-1 ring-error-500': formErrors.date }"
                  />
                  <p v-if="formErrors.date" class="text-xs text-error-600 mt-0.5">{{ formErrors.date }}</p>
                </div>
                <div>
                  <label class="label-base">{{ t("admin.attendance.holidays.color") }}</label>
                  <div class="flex h-10 items-center gap-3">
                    <input
                      v-model="form.color"
                      type="color"
                      class="h-9 w-16 cursor-pointer rounded-lg border border-neutral-300 bg-white p-1"
                      :title="t('admin.attendance.holidays.pickColor')"
                    />
                    <span
                      class="inline-block h-8 w-8 rounded-lg border border-neutral-200 shadow-sm"
                      :style="{ backgroundColor: form.color }"
                      aria-hidden="true"
                    />
                  </div>
                </div>
              </div>

              <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label class="label-base">
                    {{ t("common.type") }} <span class="text-error-600">*</span>
                  </label>
                  <select
                    v-model="form.type"
                    class="input-base"
                    :class="{ 'ring-1 ring-error-500': formErrors.type }"
                  >
                    <option value="">{{ t("admin.attendance.holidays.selectType") }}</option>
                    <option value="public">{{ t("admin.attendance.holidays.type.public") }}</option>
                    <option value="religious">{{ t("admin.attendance.holidays.type.religious") }}</option>
                    <option value="company">{{ t("admin.attendance.holidays.type.company") }}</option>
                    <option value="regional">{{ t("admin.attendance.holidays.type.regional") }}</option>
                  </select>
                  <p v-if="formErrors.type" class="text-xs text-error-600 mt-0.5">{{ formErrors.type }}</p>
                </div>
                <div>
                  <label class="label-base">{{ t("common.category") }}</label>
                  <select v-model="form.category" class="input-base">
                    <option value="">{{ t("admin.attendance.holidays.selectCategory") }}</option>
                    <option value="national">{{ t("admin.attendance.holidays.cat.national") }}</option>
                    <option value="regional">{{ t("admin.attendance.holidays.cat.regional") }}</option>
                    <option value="religious">{{ t("admin.attendance.holidays.cat.religious") }}</option>
                    <option value="corporate">{{ t("admin.attendance.holidays.cat.corporate") }}</option>
                    <option value="other">{{ t("admin.attendance.holidays.cat.other") }}</option>
                  </select>
                </div>
              </div>

              <div>
                <label class="label-base">{{ t("common.description") }}</label>
                <textarea
                  v-model="form.description"
                  rows="3"
                  class="input-base resize-y"
                  :placeholder="t('admin.attendance.holidays.descriptionPlaceholder')"
                />
              </div>
            </div>
          </section>

          <div class="flex flex-col gap-7 md:border-l md:border-neutral-100 md:pl-8">
            <section>
              <h3 class="mb-3 text-2xs font-semibold uppercase tracking-wide text-neutral-500">{{ t("admin.attendance.holidays.applicability") }}</h3>
              <div>
                <label class="label-base">
                  {{ t("admin.attendance.holidays.appliesTo") }} <span class="text-error-600">*</span>
                </label>
                <select
                  v-model="form.applicableTo"
                  class="input-base"
                  :class="{ 'ring-1 ring-error-500': formErrors.applicableTo }"
                >
                  <option value="all">{{ t("admin.attendance.holidays.applicableAll") }}</option>
                  <option value="locations">{{ t("admin.attendance.holidays.applicableLocations") }}</option>
                  <option value="department">{{ t("admin.attendance.holidays.byDepartment") }}</option>
                </select>
                <p v-if="formErrors.applicableTo" class="text-xs text-error-600 mt-0.5">
                  {{ formErrors.applicableTo }}
                </p>
              </div>
            </section>

            <section>
              <h3 class="mb-3 text-2xs font-semibold uppercase tracking-wide text-neutral-500">{{ t("admin.attendance.holidays.options") }}</h3>
              <div
                class="space-y-3 rounded-md border border-neutral-200 bg-neutral-50 p-4"
              >
                <div
                  class="flex min-h-10 items-center justify-between gap-3 border-b border-neutral-200 pb-3"
                >
                  <div class="min-w-0 pr-1">
                    <p class="text-sm font-medium text-neutral-800">{{ t("admin.attendance.holidays.recurring") }}</p>
                    <p class="text-xs leading-snug text-neutral-500">{{ t("admin.attendance.holidays.recurringHint") }}</p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    :aria-checked="form.recurring"
                    class="relative inline-flex h-5 w-9 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors"
                    :class="form.recurring ? 'bg-info-500' : 'bg-neutral-300'"
                    @click="form.recurring = !form.recurring"
                  >
                    <span
                      :class="[
                        'pointer-events-none inline-block h-4 w-4 mt-0.5 ml-0.5 transform rounded-full bg-white shadow transition',
                        form.recurring ? 'translate-x-4' : 'translate-x-0',
                      ]"
                    />
                  </button>
                </div>

                <div class="grid grid-cols-1 gap-x-5 gap-y-3 sm:grid-cols-2">
                  <div
                    v-for="opt in optionToggles"
                    :key="opt.key"
                    class="flex min-h-8 items-center justify-between gap-2"
                  >
                    <span class="truncate text-sm font-medium text-neutral-800" :title="opt.label">{{
                      opt.label
                    }}</span>
                    <button
                      type="button"
                      role="switch"
                      :aria-checked="form[opt.key]"
                      class="relative inline-flex h-5 w-9 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors"
                      :class="form[opt.key] ? 'bg-info-500' : 'bg-neutral-300'"
                      @click="form[opt.key] = !form[opt.key]"
                    >
                      <span
                        :class="[
                          'pointer-events-none inline-block h-4 w-4 mt-0.5 ml-0.5 transform rounded-full bg-white shadow transition',
                          form[opt.key] ? 'translate-x-4' : 'translate-x-0',
                        ]"
                      />
                    </button>
                  </div>
                </div>
              </div>
            </section>
          </div>
        </div>

        <div
          class="flex shrink-0 flex-wrap justify-end gap-2 border-t border-neutral-200 bg-neutral-50 px-5 py-3"
        >
          <button
            type="button"
            class="btn-outline"
            :disabled="saving"
            @click="closeModal"
          >
            {{ t("common.cancel") }}
          </button>
          <button
            type="button"
            class="btn-primary"
            :disabled="saving"
            @click="submitForm"
          >
            <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M8 3H5a2 2 0 00-2 2v12a2 2 0 002 2h2m10-2h2a2 2 0 002-2V8l-4-4H8V3zM8 3v4h5V3M8 7v1h.01M12 7v1h.01M16 7v1h.01M8 11h8M8 15h5"
              />
            </svg>
            {{ saving ? t("common.saving") : t("admin.attendance.holidays.save") }}
          </button>
        </div>
      </div>
    </div>

    <ConfirmDialog
      v-model="deleteOpen"
      :title="t('admin.attendance.holidays.deleteTitle')"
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
import { computed, h, onMounted, onUnmounted } from "vue";
import ConfirmDialog from "../components/common/ConfirmDialog.vue";
import { useHolidays } from "./holidays/composables/useHolidays.js";
import { useI18n } from "../i18n/index.js";
import { Plus } from "lucide-vue-next";
import PageHero from "../components/common/PageHero.vue";
import TableRowMenu from "../components/common/TableRowMenu.vue";
import ListingTableShell from "../components/leave-management/ListingTableShell.vue";

const { t, bcp47 } = useI18n();

const PropertyIcon = {
  props: { kind: { type: String, default: "info" } },
  setup(props) {
    return () => {
      const base =
        "inline-flex items-center justify-center w-7 h-7 rounded-md border text-neutral-500";
      if (props.kind === "share") {
        return h(
          "span",
          {
            class: `${base} bg-success-50 border-success-200/60 text-success-600`,
            title: t("admin.attendance.holidays.prop.share"),
          },
          [
            h(
              "svg",
              { class: "w-3.5 h-3.5", fill: "none", stroke: "currentColor", viewBox: "0 0 24 24" },
              [
                h("path", {
                  "stroke-linecap": "round",
                  "stroke-linejoin": "round",
                  "stroke-width": "2",
                  d: "M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z",
                }),
              ]
            ),
          ]
        );
      }
      if (props.kind === "info") {
        return h(
          "span",
          {
            class: `${base} bg-neutral-100 border-neutral-200 text-neutral-500`,
            title: t("admin.attendance.holidays.prop.info"),
          },
          [
            h(
              "svg",
              { class: "w-3.5 h-3.5", fill: "currentColor", viewBox: "0 0 20 20" },
              [
                h("path", {
                  "fill-rule": "evenodd",
                  d: "M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z",
                  "clip-rule": "evenodd",
                }),
              ]
            ),
          ]
        );
      }
      if (props.kind === "clock") {
        return h(
          "span",
          {
            class: `${base} bg-info-50 border-info-200/60 text-info-600`,
            title: t("admin.attendance.holidays.prop.clock"),
          },
          [
            h(
              "svg",
              { class: "w-3.5 h-3.5", fill: "none", stroke: "currentColor", viewBox: "0 0 24 24" },
              [
                h("path", {
                  "stroke-linecap": "round",
                  "stroke-linejoin": "round",
                  "stroke-width": "2",
                  d: "M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z",
                }),
              ]
            ),
          ]
        );
      }
      if (props.kind === "lock") {
        return h(
          "span",
          {
            class: `${base} bg-warning-50 border-warning-200/60 text-warning-700`,
            title: t("admin.attendance.holidays.prop.lock"),
          },
          [
            h(
              "svg",
              { class: "w-3.5 h-3.5", fill: "none", stroke: "currentColor", viewBox: "0 0 24 24" },
              [
                h("path", {
                  "stroke-linecap": "round",
                  "stroke-linejoin": "round",
                  "stroke-width": "2",
                  d: "M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z",
                }),
              ]
            ),
          ]
        );
      }
      return h("span");
    };
  },
};

const optionToggles = computed(() => [
  { key: "optionalHoliday", label: t("admin.attendance.holidays.opt.optional") },
  { key: "restrictedHoliday", label: t("admin.attendance.holidays.opt.restricted") },
  { key: "halfDay", label: t("admin.attendance.holidays.opt.halfDay") },
  { key: "visibleToEmployees", label: t("admin.attendance.holidays.opt.visible") },
  { key: "sendNotification", label: t("admin.attendance.holidays.opt.notify") },
]);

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
  formErrors,
  deleteOpen,
  deleteMessage,
  filteredHolidays,
  totalPages,
  startIndex,
  endIndex,
  paginatedHolidays,
  loadData,
  toggleMenu,
  closeMenus,
  openAddHoliday,
  editHoliday,
  closeModal,
  submitForm,
  requestDelete,
  confirmDelete,
  cancelDelete,
} = useHolidays();

function dateIso(dateString) {
  if (!dateString) return "—";
  return dateString;
}

function dayName(dateString) {
  const d = new Date(dateString + "T12:00:00");
  return d.toLocaleDateString(bcp47.value, { weekday: "long" });
}

function typeLabel(type) {
  return t(`admin.attendance.holidays.type.${type}`);
}

function typeClass(type) {
  const map = {
    public: "bg-secondary-100 text-secondary-700 border border-secondary-200/60",
    religious: "bg-primary-100 text-primary-800 border border-primary-200/60",
    company: "bg-success-100 text-success-800 border border-success-200/50",
    regional: "bg-warning-100 text-warning-800 border border-warning-200/60",
  };
  return map[type] || "bg-neutral-100 text-neutral-700";
}

onMounted(() => {
  loadData();
  document.addEventListener("click", closeMenus);
});

onUnmounted(() => {
  document.removeEventListener("click", closeMenus);
});
</script>
