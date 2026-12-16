<template>
  <div class="px-4 py-4 sm:px-8 sm:py-6">
    <PageHero title="Règles pays" :breadcrumbs="[{ label: 'Super Admin' }, { label: 'Règles pays' }]" />

    <p class="mb-6 max-w-3xl text-sm text-neutral-600">
      Règles de rupture du contrat, congés légaux et plan comptable de paie, par pays et datées. Une version s’applique à
      partir de sa date (date de sortie pour un décompte final, 1er janvier de l’année pour les congés, fin du mois exporté
      pour la comptabilité) ; sans version, l’application utilise les règles livrées. Les cotisations et barèmes se versionnent dans « Cotisations légales ».
    </p>

    <div class="mb-6 flex flex-wrap items-end gap-4">
      <label class="text-sm">
        <span class="mb-1 block font-medium text-neutral-800">Pays</span>
        <select v-model="country" class="input-base min-w-[14rem]">
          <option v-for="c in countries" :key="c.code" :value="c.code">{{ c.name }} ({{ c.code }})</option>
        </select>
      </label>
      <div class="flex gap-2 border-b border-neutral-200">
        <button
          v-for="(label, k) in KINDS"
          :key="k"
          type="button"
          class="-mb-px border-b-2 px-4 py-2 text-sm font-medium"
          :class="kind === k ? 'border-secondary-600 text-secondary-700' : 'border-transparent text-neutral-500 hover:text-neutral-800'"
          @click="kind = k"
        >
          {{ label }}
        </button>
      </div>
    </div>

    <div v-if="error" class="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{{ error }}</div>
    <div v-if="saved" class="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800" role="status">Version enregistrée.</div>
    <p v-if="loading" class="text-sm text-neutral-500">Chargement…</p>

    <template v-if="history && !loading">
      <section class="mb-6 rounded-xl border border-neutral-200 bg-white p-4 shadow-sm">
        <h2 class="mb-2 text-sm font-semibold text-neutral-900">Historique</h2>
        <p v-if="!history.file_default && !history.versions.length" class="text-sm text-neutral-500">Aucune règle pour ce pays : créez la première version.</p>
        <ul class="divide-y divide-neutral-100 text-sm">
          <li v-for="v in history.versions" :key="v.id" class="flex flex-wrap items-start justify-between gap-3 py-2">
            <div>
              <p class="font-medium text-neutral-900">
                À partir du {{ formatDate(v.effective_from) }}
                <span v-if="v.is_current" class="ml-2 rounded bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-800">En vigueur</span>
                <span v-else-if="v.is_future" class="ml-2 rounded bg-sky-50 px-2 py-0.5 text-xs font-semibold text-sky-800">À venir</span>
              </p>
              <p class="text-xs text-neutral-500">
                {{ [v.legal_reference, v.note, v.created_by ? `saisie par ${v.created_by}` : null].filter(Boolean).join(" · ") }}
              </p>
            </div>
            <div class="flex gap-3">
              <button type="button" class="text-sm text-primary-600 hover:text-primary-800" @click="fill(v.payload)">Reprendre</button>
              <button v-if="v.is_future" type="button" class="text-sm text-red-600 hover:text-red-800" :disabled="busy" @click="remove(v)">Supprimer</button>
            </div>
          </li>
          <li v-if="history.file_default" class="flex flex-wrap items-start justify-between gap-3 py-2">
            <p class="font-medium text-neutral-900">
              Règles livrées avec l’application<span v-if="history.name && kind === 'accounting'"> ({{ history.name }})</span>
              <span v-if="history.file_is_current" class="ml-2 rounded bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-800">En vigueur</span>
            </p>
            <button type="button" class="text-sm text-primary-600 hover:text-primary-800" @click="fill(history.file_default)">Reprendre</button>
          </li>
        </ul>
      </section>

      <form class="space-y-5 rounded-xl border border-neutral-200 bg-white p-4 shadow-sm" @submit.prevent="submit">
        <h2 class="text-sm font-semibold text-neutral-900">Nouvelle version</h2>
        <div class="grid gap-4 sm:grid-cols-3">
          <label class="text-sm">
            <span class="mb-1 block font-medium text-neutral-800">Applicable à partir du <span class="text-red-500">*</span></span>
            <input v-model="meta.effective_from" type="date" required class="input-base w-full" />
          </label>
          <label class="text-sm sm:col-span-2">
            <span class="mb-1 block font-medium text-neutral-800">Texte de référence</span>
            <input v-model="meta.legal_reference" type="text" maxlength="255" class="input-base w-full" placeholder="Ex. avis du cabinet, convention collective…" />
          </label>
        </div>

        <TerminationRulesForm v-if="kind === 'termination'" v-model="forms.termination" />
        <LeaveRulesForm v-else-if="kind === 'leave'" v-model="forms.leave" />
        <AccountingPlanForm v-else v-model="forms.accounting" />

        <label class="block text-sm">
          <span class="mb-1 block font-medium text-neutral-800">Commentaire</span>
          <textarea v-model="meta.note" rows="2" maxlength="2000" class="input-base w-full" />
        </label>
        <div class="flex justify-end">
          <button type="submit" class="btn-primary" :disabled="busy">Enregistrer la version</button>
        </div>
      </form>
    </template>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref, watch } from "vue";
import PageHero from "../../../components/common/PageHero.vue";
import { parseApiError } from "../../../utils/apiErrors.js";
import { countriesApiService } from "../../organization/services/countries.api.service.js";
import AccountingPlanForm from "./components/AccountingPlanForm.vue";
import LeaveRulesForm from "./components/LeaveRulesForm.vue";
import TerminationRulesForm from "./components/TerminationRulesForm.vue";
import { countryRulesApi } from "./services/country-rules.api.service.js";

/** Règles pays datées (3.2) : rupture du contrat et plan comptable. */
const KINDS = { termination: "Rupture du contrat", leave: "Congés légaux", accounting: "Plan comptable" };

const countries = ref([{ code: "CD", name: "RD Congo" }]);
const country = ref("CD");
const kind = ref("termination");
const history = ref(null);
const loading = ref(false);
const busy = ref(false);
const error = ref("");
const saved = ref(false);
const meta = reactive({ effective_from: "", legal_reference: "", note: "" });
/** Une saisie par type de règles. */
const forms = reactive({ termination: null, leave: null, accounting: null });

function firstOfNextMonth() {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() + 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;
}

function formatDate(iso) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric" });
}

/** Copie profonde : le formulaire ne modifie jamais l'historique affiché. */
function fill(payload) {
  const copy = payload ? JSON.parse(JSON.stringify(payload)) : null;
  forms[kind.value] = copy;
}

function resetForm() {
  Object.assign(meta, { effective_from: firstOfNextMonth(), legal_reference: "", note: "" });
  const current = history.value?.versions.find((v) => v.is_current)?.payload ?? history.value?.file_default ?? null;
  fill(current);
}

async function load() {
  loading.value = true;
  error.value = "";
  saved.value = false;
  try {
    history.value = await countryRulesApi.history(country.value, kind.value);
    resetForm();
  } catch (e) {
    history.value = null;
    error.value = parseApiError(e);
  } finally {
    loading.value = false;
  }
}

async function submit() {
  busy.value = true;
  error.value = "";
  saved.value = false;
  try {
    history.value = await countryRulesApi.create(country.value, kind.value, {
      effective_from: meta.effective_from,
      legal_reference: meta.legal_reference.trim() || null,
      note: meta.note.trim() || null,
      payload: forms[kind.value],
    });
    resetForm();
    saved.value = true;
  } catch (e) {
    error.value = parseApiError(e);
  } finally {
    busy.value = false;
  }
}

async function remove(version) {
  busy.value = true;
  error.value = "";
  try {
    history.value = await countryRulesApi.remove(country.value, kind.value, version.id);
  } catch (e) {
    error.value = parseApiError(e);
  } finally {
    busy.value = false;
  }
}

watch([country, kind], load);

onMounted(async () => {
  const list = await countriesApiService.fetchAll().catch(() => []);
  if (list.length) countries.value = list.map((c) => ({ code: c.code, name: c.name }));
  await load();
});
</script>
