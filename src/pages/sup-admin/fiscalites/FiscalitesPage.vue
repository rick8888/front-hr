<template>
  <div class="px-4 py-4 sm:px-8 sm:py-6">
    <PageHero
      title="Fiscalités"
      :breadcrumbs="[{ label: 'Super Admin' }, { label: 'Fiscalités' }]"
    />

    <div
      role="status"
      class="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
    >
      <p class="font-semibold">Hub unifié — source de vérité du moteur de paie</p>
      <p class="mt-1">
        Les cotisations et obligations éditées ici sont celles consommées par le calcul de paie et les déclarations tenant.
        Raccourcis :
        <RouterLink class="font-semibold underline" to="/sup-admin/cotisations">Cotisations</RouterLink>
        ·
        <RouterLink class="font-semibold underline" to="/sup-admin/declarations">Déclarations</RouterLink>
      </p>
    </div>

    <p
      v-if="store.error"
      role="alert"
      class="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
    >
      {{ store.error }}
    </p>

    <div class="mb-6 max-w-sm">
      <label class="mb-1 block text-sm font-medium text-neutral-800">Pays</label>
      <select
        :value="store.selectedCountryId"
        class="input-base w-full text-sm"
        :disabled="store.loading"
        @change="store.selectCountry(Number($event.target.value))"
      >
        <option v-for="c in store.countries" :key="c.id" :value="c.id">
          {{ c.name }} ({{ c.code }}) — {{ c.currency }}
        </option>
      </select>
    </div>

    <div v-if="store.loading && !store.fiscalProfile" class="py-16 text-center text-sm text-neutral-500">
      Chargement du profil fiscal…
    </div>

    <div v-else-if="store.fiscalProfile" class="space-y-6">
      <FiscalProfilePanel
        :profile="store.fiscalProfile"
        :active-rules-count="store.activeTaxesCount"
        :active-obligations-count="store.activeObligationsCount"
      />

      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard title="Cotisations actives" :value="store.activeTaxesCount" unit-label="Règles" tone="green" :loading="store.loading" />
        <KpiCard title="Sociales" :value="store.socialTaxesCount" unit-label="CNSS, AMO…" tone="blue" :loading="store.loading" />
        <KpiCard title="Fiscales" :value="store.fiscalTaxesCount" unit-label="IR, IPR…" tone="violet" :loading="store.loading" />
        <KpiCard title="Obligations" :value="store.activeObligationsCount" unit-label="Échéances" tone="neutral" :loading="store.loading" />
      </div>

      <!-- Cotisations légales -->
      <ListingTableShell
        search-id="fiscal-legal-taxes-search"
        search-placeholder="Rechercher une cotisation…"
        add-button-label="+ Nouvelle cotisation"
        :total="taxesTotal"
        :range-from="taxesRange.from"
        :range-to="taxesRange.to"
        :current-page="taxesPage"
        :page-count="taxesPageCount"
        :page-size="taxesPageSize"
        :search-query="taxesSearch"
        @add="openCreateTax"
        @update:current-page="taxesPage = $event"
        @update:page-size="taxesPageSize = $event"
        @update:search-query="taxesSearch = $event"
      >
        <thead>
          <tr class="border-b border-neutral-200 bg-neutral-50/80">
            <th class="px-4 py-3 text-left text-xs font-semibold uppercase text-neutral-500">Code</th>
            <th class="px-4 py-3 text-left text-xs font-semibold uppercase text-neutral-500">Libellé</th>
            <th class="px-4 py-3 text-left text-xs font-semibold uppercase text-neutral-500">Nature</th>
            <th class="px-4 py-3 text-left text-xs font-semibold uppercase text-neutral-500">Calcul</th>
            <th class="px-4 py-3 text-left text-xs font-semibold uppercase text-neutral-500">Base</th>
            <th class="px-4 py-3 text-left text-xs font-semibold uppercase text-neutral-500">Taux ER</th>
            <th class="px-4 py-3 text-left text-xs font-semibold uppercase text-neutral-500">Taux EE</th>
            <th class="px-4 py-3 text-left text-xs font-semibold uppercase text-neutral-500">Statut</th>
            <th class="px-4 py-3 text-right text-xs font-semibold uppercase text-neutral-500">Actions</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-neutral-100">
          <tr v-if="store.loading">
            <td colspan="9" class="px-6 py-12 text-center text-sm text-neutral-500">Chargement…</td>
          </tr>
          <tr v-else-if="!taxesRows.length">
            <td colspan="9" class="px-6 py-12 text-center text-sm text-neutral-500">
              Aucune cotisation pour ce pays. Les règles inactives « À VALIDER » n’apparaissent qu’après activation côté seed/API.
            </td>
          </tr>
          <template v-else>
          <tr
            v-for="tax in taxesRows"
            :key="tax.id"
            class="hover:bg-neutral-50/60"
            :class="{ 'opacity-60': !tax.is_active }"
          >
            <td class="px-4 py-3 font-mono text-xs font-semibold text-neutral-800">{{ tax.code }}</td>
            <td class="px-4 py-3">
              <p class="text-sm font-medium text-neutral-800">{{ tax.name }}</p>
              <p v-if="tax.effective_from" class="mt-0.5 text-[11px] text-neutral-400">
                Effet {{ tax.effective_from }}
                <span v-if="tax.effective_to"> → {{ tax.effective_to }}</span>
              </p>
            </td>
            <td class="px-4 py-3"><LegalTaxCategoryBadge :tax="tax" /></td>
            <td class="px-4 py-3">
              <LegalTaxTypeBadge :type="tax.type" />
              <p v-if="tax.type === 'progressive'" class="mt-1 text-xs text-neutral-500">
                {{ tax.brackets?.length ?? 0 }} tranche(s)
              </p>
            </td>
            <td class="px-4 py-3 text-sm text-neutral-600">{{ baseTargetLabel(tax.base_target) }}</td>
            <td class="px-4 py-3 text-sm text-neutral-800">
              <template v-if="tax.type === 'percent' || tax.type === 'formula'">
                {{ formatRatePercent(tax.employer_rate) }}
              </template>
              <template v-else-if="tax.type === 'fixed'">
                {{ formatAmount(tax.employer_rate, currency) }}
              </template>
              <span v-else class="text-neutral-400">—</span>
            </td>
            <td class="px-4 py-3 text-sm text-neutral-800">
              <template v-if="tax.type === 'percent' || tax.type === 'formula'">
                {{ formatRatePercent(tax.employee_rate) }}
              </template>
              <template v-else-if="tax.type === 'fixed'">
                {{ formatAmount(tax.employee_rate, currency) }}
              </template>
              <span v-else class="text-neutral-400">—</span>
            </td>
            <td class="px-4 py-3">
              <span
                class="inline-flex rounded-md px-2 py-0.5 text-xs font-semibold"
                :class="tax.is_active ? 'bg-emerald-50 text-emerald-800' : 'bg-neutral-100 text-neutral-500'"
              >
                {{ tax.is_active ? "Active" : "Inactive" }}
              </span>
            </td>
            <td class="whitespace-nowrap px-4 py-3 text-right">
              <button
                type="button"
                class="mr-2 text-sm font-medium text-primary-600 hover:text-primary-800"
                :disabled="store.saving"
                @click="openEditTax(tax)"
              >
                Modifier
              </button>
              <button
                type="button"
                class="text-sm text-red-600 hover:text-red-800"
                :disabled="store.saving"
                @click="requestDeleteTax(tax)"
              >
                Suppr.
              </button>
            </td>
          </tr>
          </template>
        </tbody>
      </ListingTableShell>

      <!-- Obligations de déclaration -->
      <ListingTableShell
        search-id="fiscal-obligations-search"
        search-placeholder="Rechercher une obligation…"
        add-button-label="+ Nouvelle obligation"
        :total="obligationsTotal"
        :range-from="obligationsRange.from"
        :range-to="obligationsRange.to"
        :current-page="obligationsPage"
        :page-count="obligationsPageCount"
        :page-size="obligationsPageSize"
        :search-query="obligationsSearch"
        @add="openCreateObligation"
        @update:current-page="obligationsPage = $event"
        @update:page-size="obligationsPageSize = $event"
        @update:search-query="obligationsSearch = $event"
      >
        <thead>
          <tr class="border-b border-neutral-200 bg-neutral-50/80">
            <th class="px-4 py-3 text-left text-xs font-semibold uppercase text-neutral-500">Code</th>
            <th class="px-4 py-3 text-left text-xs font-semibold uppercase text-neutral-500">Libellé</th>
            <th class="px-4 py-3 text-left text-xs font-semibold uppercase text-neutral-500">Type</th>
            <th class="px-4 py-3 text-left text-xs font-semibold uppercase text-neutral-500">Organisme</th>
            <th class="px-4 py-3 text-left text-xs font-semibold uppercase text-neutral-500">Fréquence</th>
            <th class="px-4 py-3 text-left text-xs font-semibold uppercase text-neutral-500">Échéance</th>
            <th class="px-4 py-3 text-left text-xs font-semibold uppercase text-neutral-500">Cotisations liées</th>
            <th class="px-4 py-3 text-left text-xs font-semibold uppercase text-neutral-500">Statut</th>
            <th class="px-4 py-3 text-right text-xs font-semibold uppercase text-neutral-500">Actions</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-neutral-100">
          <tr v-if="!obligationsRows.length">
            <td colspan="9" class="px-6 py-12 text-center text-sm text-neutral-500">
              Aucune obligation pour ce pays.
            </td>
          </tr>
          <template v-else>
          <tr
            v-for="row in obligationsRows"
            :key="row.id"
            class="hover:bg-neutral-50/60"
            :class="{ 'opacity-60': !row.is_active }"
          >
            <td class="px-4 py-3 font-mono text-xs font-semibold text-neutral-800">{{ row.code }}</td>
            <td class="px-4 py-3 text-sm font-medium text-neutral-800">{{ row.name }}</td>
            <td class="px-4 py-3">
              <span
                class="inline-flex rounded-md px-2 py-0.5 text-xs font-semibold"
                :class="row.type === 'fiscal' ? 'bg-violet-50 text-violet-800' : 'bg-sky-50 text-sky-800'"
              >
                {{ typeLabel(row.type) }}
              </span>
            </td>
            <td class="px-4 py-3 text-sm text-neutral-600">{{ row.authority || "—" }}</td>
            <td class="px-4 py-3 text-sm text-neutral-600">{{ frequencyLabel(row.frequency) }}</td>
            <td class="px-4 py-3 text-sm text-neutral-800">
              {{ row.due_rule_label }}
              <p v-if="row.grace_days" class="text-xs text-neutral-500">+{{ row.grace_days }}j de grâce</p>
            </td>
            <td class="px-4 py-3">
              <div class="flex flex-wrap gap-1">
                <span
                  v-for="code in (row.linked_rule_codes ?? []).slice(0, 3)"
                  :key="code"
                  class="rounded bg-neutral-100 px-1.5 py-0.5 font-mono text-[10px] text-neutral-600"
                >
                  {{ code }}
                </span>
                <span v-if="(row.linked_rule_codes ?? []).length > 3" class="text-xs text-neutral-400">
                  +{{ row.linked_rule_codes.length - 3 }}
                </span>
                <span v-if="!(row.linked_rule_codes ?? []).length" class="text-sm text-neutral-400">—</span>
              </div>
            </td>
            <td class="px-4 py-3">
              <span
                class="inline-flex rounded-md px-2 py-0.5 text-xs font-semibold"
                :class="row.is_active ? 'bg-emerald-50 text-emerald-800' : 'bg-neutral-100 text-neutral-500'"
              >
                {{ row.is_active ? "Active" : "Inactive" }}
              </span>
            </td>
            <td class="whitespace-nowrap px-4 py-3 text-right">
              <button
                type="button"
                class="mr-2 text-sm font-medium text-primary-600 hover:text-primary-800"
                :disabled="store.saving"
                @click="openEditObligation(row)"
              >
                Modifier
              </button>
              <button
                type="button"
                class="text-sm text-red-600 hover:text-red-800"
                :disabled="store.saving"
                @click="requestDeleteObligation(row)"
              >
                Suppr.
              </button>
            </td>
          </tr>
          </template>
        </tbody>
      </ListingTableShell>
    </div>

    <LegalTaxFormModal
      v-model:open="taxModalOpen"
      :tax="editingTax"
      :countries="store.countries"
      :default-country-id="store.selectedCountryId"
      :disabled="store.saving"
      @save="onSaveTax"
    />

    <ComplianceObligationFormModal
      v-model:open="obligationModalOpen"
      :obligation="editingObligation"
      :countries="store.countries"
      :legal-taxes="store.legalTaxes"
      :default-country-id="store.selectedCountryId"
      :disabled="store.saving"
      @save="onSaveObligation"
    />

    <ConfirmDialog
      v-model="deleteOpen"
      :title="deleteTitle"
      :message="deleteMessage"
      confirm-text="Supprimer"
      variant="danger"
      :busy="store.saving"
      @confirm="confirmDelete"
    />
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from "vue";
import { storeToRefs } from "pinia";
import { RouterLink } from "vue-router";
import PageHero from "../../../components/common/PageHero.vue";
import KpiCard from "../../../components/common/KpiCard.vue";
import ConfirmDialog from "../../../components/common/ConfirmDialog.vue";
import ListingTableShell from "../../../components/leave-management/ListingTableShell.vue";
import FiscalProfilePanel from "./components/FiscalProfilePanel.vue";
import LegalTaxCategoryBadge from "../cotisations/components/LegalTaxCategoryBadge.vue";
import LegalTaxTypeBadge from "../cotisations/components/LegalTaxTypeBadge.vue";
import LegalTaxFormModal from "../cotisations/components/LegalTaxFormModal.vue";
import ComplianceObligationFormModal from "../declarations/components/ComplianceObligationFormModal.vue";
import {
  baseTargetLabel,
  formatRatePercent,
  formatAmount,
} from "../../../data/legal-tax/index.js";
import { typeLabel, frequencyLabel } from "../../../data/compliance-obligation/index.js";
import { useTaxStore } from "./store/tax.store.js";
import { usePaginatedSearch } from "../../../composables/usePaginatedSearch.js";

const store = useTaxStore();
const { legalTaxes, obligations, selectedCountry } = storeToRefs(store);

const currency = computed(() => selectedCountry.value?.currency ?? "EUR");

const {
  searchQuery: taxesSearch,
  page: taxesPage,
  pageSize: taxesPageSize,
  totalFiltered: taxesTotal,
  pageCount: taxesPageCount,
  paginatedRows: taxesRows,
  rangeLabel: taxesRange,
} = usePaginatedSearch(legalTaxes, {
  pageSize: 10,
  searchFields: ["code", "name", "description", "category", "type", "base_target"],
});

const {
  searchQuery: obligationsSearch,
  page: obligationsPage,
  pageSize: obligationsPageSize,
  totalFiltered: obligationsTotal,
  pageCount: obligationsPageCount,
  paginatedRows: obligationsRows,
  rangeLabel: obligationsRange,
} = usePaginatedSearch(obligations, {
  pageSize: 10,
  searchFields: ["code", "name", "description", "authority", "type"],
});

const taxModalOpen = ref(false);
const editingTax = ref(null);
const obligationModalOpen = ref(false);
const editingObligation = ref(null);
const deleteOpen = ref(false);
const deleteTitle = ref("");
const deleteMessage = ref("");
const pendingDelete = ref(null);

function openCreateTax() {
  editingTax.value = null;
  taxModalOpen.value = true;
}
function openEditTax(tax) {
  editingTax.value = tax;
  taxModalOpen.value = true;
}
async function onSaveTax(payload) {
  if (editingTax.value?.id) {
    await store.updateLegalTax(editingTax.value.id, payload);
  } else {
    await store.createLegalTax(payload);
  }
}
function requestDeleteTax(tax) {
  pendingDelete.value = { kind: "tax", id: tax.id };
  deleteTitle.value = "Supprimer cette cotisation ?";
  deleteMessage.value = `Supprimer ${tax.code} — ${tax.name} ? Impact direct sur le moteur de paie.`;
  deleteOpen.value = true;
}

function openCreateObligation() {
  editingObligation.value = null;
  obligationModalOpen.value = true;
}
function openEditObligation(row) {
  editingObligation.value = row;
  obligationModalOpen.value = true;
}
async function onSaveObligation(payload) {
  if (editingObligation.value?.id) {
    await store.updateObligation(editingObligation.value.id, payload);
  } else {
    await store.createObligation(payload);
  }
}
function requestDeleteObligation(row) {
  pendingDelete.value = { kind: "obligation", id: row.id };
  deleteTitle.value = "Supprimer cette obligation ?";
  deleteMessage.value = `Supprimer ${row.code} — ${row.name} ?`;
  deleteOpen.value = true;
}

async function confirmDelete() {
  if (pendingDelete.value?.kind === "tax") {
    await store.deleteLegalTax(pendingDelete.value.id);
  } else if (pendingDelete.value?.kind === "obligation") {
    await store.deleteObligation(pendingDelete.value.id);
  }
  pendingDelete.value = null;
  deleteOpen.value = false;
}

onMounted(() => store.init());
</script>
