<template>
  <Modal :model-value="open" :title="`Versions — ${tax?.code ?? ''}`" size="xl" hide-footer @update:model-value="$emit('update:open', $event)">
    <div v-if="open" class="space-y-6">
      <p class="text-sm text-neutral-600">
        Un changement légal (nouveau taux, plafond, barème) se saisit en <strong>nouvelle version</strong> à partir d’un mois :
        les paies des mois précédents gardent les anciennes valeurs. « Modifier » la cotisation corrige au contraire tout l’historique.
      </p>

      <div v-if="error" class="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{{ error }}</div>
      <div v-if="notice" class="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800" role="status">{{ notice }}</div>
      <p v-if="loading" class="text-sm text-neutral-500">Chargement…</p>

      <template v-if="history && !loading">
        <!-- Historique -->
        <section>
          <h3 class="mb-2 text-sm font-semibold text-neutral-900">Historique</h3>
          <ul class="divide-y divide-neutral-100 rounded-lg border border-neutral-200">
            <li v-for="v in history.versions" :key="v.id" class="flex flex-wrap items-start justify-between gap-3 px-4 py-3 text-sm">
              <div>
                <p class="font-medium text-neutral-900">
                  À partir du {{ formatDate(v.effective_from) }}
                  <span v-if="v.is_current" class="ml-2 rounded bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-800">En vigueur</span>
                  <span v-else-if="v.is_future" class="ml-2 rounded bg-sky-50 px-2 py-0.5 text-xs font-semibold text-sky-800">À venir</span>
                </p>
                <p class="mt-1 text-neutral-600">{{ summary(v) }}</p>
                <p v-if="v.legal_reference || v.note" class="mt-1 text-xs text-neutral-500">
                  {{ [v.legal_reference, v.note].filter(Boolean).join(" · ") }}
                </p>
                <p class="mt-1 text-xs text-neutral-400">Saisie par {{ v.created_by || "—" }}</p>
              </div>
              <button
                type="button"
                class="text-sm text-red-600 hover:text-red-800 disabled:text-neutral-300"
                :disabled="busy || v.locked"
                :title="v.locked ? 'Déjà utilisée par des bulletins validés ou payés' : ''"
                @click="remove(v)"
              >
                Supprimer
              </button>
            </li>
            <li class="px-4 py-3 text-sm">
              <p class="font-medium text-neutral-900">
                Valeurs d’origine (fiche de la cotisation)
                <span v-if="history.initial.is_current" class="ml-2 rounded bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-800">En vigueur</span>
              </p>
              <p class="mt-1 text-neutral-600">{{ summary(history.initial) }}</p>
            </li>
          </ul>
        </section>

        <!-- Nouvelle version -->
        <form class="space-y-4 rounded-lg border border-neutral-200 p-4" @submit.prevent="submit">
          <h3 class="text-sm font-semibold text-neutral-900">Nouvelle version</h3>
          <p class="text-xs text-neutral-500">Pré-remplie avec les valeurs en vigueur : ne changez que ce qui évolue.</p>
          <div class="grid gap-4 sm:grid-cols-3">
            <label class="text-sm">
              <span class="mb-1 block font-medium text-neutral-800">Applicable à partir du mois <span class="text-red-500">*</span></span>
              <input v-model="form.month" type="month" required class="input-base w-full" />
            </label>
            <label class="text-sm sm:col-span-2">
              <span class="mb-1 block font-medium text-neutral-800">Texte de référence</span>
              <input v-model="form.legal_reference" type="text" maxlength="255" class="input-base w-full" placeholder="Ex. Arrêté ministériel n° …" />
            </label>
            <template v-if="!isProgressive">
              <label class="text-sm">
                <span class="mb-1 block font-medium text-neutral-800">{{ isFixed ? "Montant employeur" : "Taux employeur (%)" }}</span>
                <input v-model.number="form.employer" type="number" min="0" step="any" class="input-base w-full" />
              </label>
              <label class="text-sm">
                <span class="mb-1 block font-medium text-neutral-800">{{ isFixed ? "Montant salarié" : "Taux salarié (%)" }}</span>
                <input v-model.number="form.employee" type="number" min="0" step="any" class="input-base w-full" />
              </label>
            </template>
            <label class="text-sm">
              <span class="mb-1 block font-medium text-neutral-800">Plafond ({{ currency }})</span>
              <input v-model="form.ceiling" type="number" min="0" step="any" class="input-base w-full" placeholder="Aucun" />
            </label>
            <label class="text-sm">
              <span class="mb-1 block font-medium text-neutral-800">Plancher ({{ currency }})</span>
              <input v-model="form.floor" type="number" min="0" step="any" class="input-base w-full" placeholder="Aucun" />
            </label>
          </div>

          <TaxBracketsEditor v-if="isProgressive" v-model="form.brackets" :currency="currency" />

          <details class="text-sm" :open="hasFormulas">
            <summary class="cursor-pointer font-medium text-neutral-800">Formules et condition</summary>
            <div class="mt-3 grid gap-4 sm:grid-cols-3">
              <label>
                <span class="mb-1 block text-neutral-700">Formule</span>
                <input v-model="form.formula" type="text" class="input-base w-full font-mono text-xs" />
              </label>
              <label>
                <span class="mb-1 block text-neutral-700">Formule part employeur</span>
                <input v-model="form.employer_formula" type="text" class="input-base w-full font-mono text-xs" />
              </label>
              <label>
                <span class="mb-1 block text-neutral-700">Condition d’application</span>
                <input v-model="form.applies_if" type="text" class="input-base w-full font-mono text-xs" />
              </label>
            </div>
          </details>

          <label class="block text-sm">
            <span class="mb-1 block font-medium text-neutral-800">Commentaire</span>
            <textarea v-model="form.note" rows="2" maxlength="2000" class="input-base w-full" />
          </label>

          <div class="flex justify-end gap-3">
            <button type="button" class="btn-outline" :disabled="busy" @click="$emit('update:open', false)">Fermer</button>
            <button type="submit" class="btn-primary" :disabled="busy">Enregistrer la version</button>
          </div>
        </form>
      </template>
    </div>
  </Modal>
</template>

<script setup>
import { computed, reactive, ref, watch } from "vue";
import Modal from "../../../../components/common/Modal.vue";
import { formatAmount, formatRatePercent } from "../../../../data/legal-tax/index.js";
import { parseApiError } from "../../../../utils/apiErrors.js";
import { legalTaxApiService } from "../services/legal-tax.api.service.js";
import TaxBracketsEditor from "./TaxBracketsEditor.vue";

/** Versions datées d'une cotisation (3.2). */
const props = defineProps({
  open: { type: Boolean, default: false },
  tax: { type: Object, default: null },
  currency: { type: String, default: "CDF" },
});
const emit = defineEmits(["update:open", "changed"]);

const history = ref(null);
const loading = ref(false);
const busy = ref(false);
const error = ref("");
const notice = ref("");
const form = reactive({});

const isProgressive = computed(() => props.tax?.type === "progressive");
const isFixed = computed(() => props.tax?.type === "fixed");
const hasFormulas = computed(() => !!(form.formula || form.employer_formula || form.applies_if));

function nextMonth() {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() + 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

/** Un taux est saisi en % pour un calcul en pourcentage, en montant pour un forfait. */
const toInput = (rate) => (isFixed.value ? Number(rate || 0) : Math.round(Number(rate || 0) * 1e6) / 1e4);
const fromInput = (value) => (isFixed.value ? Number(value || 0) : Number(value || 0) / 100);

function fill(values) {
  Object.assign(form, {
    month: nextMonth(),
    legal_reference: "",
    note: "",
    employer: toInput(values.employer_rate),
    employee: toInput(values.employee_rate),
    ceiling: values.ceiling ?? "",
    floor: values.floor ?? "",
    formula: values.formula ?? "",
    employer_formula: values.employer_formula ?? "",
    applies_if: values.applies_if ?? "",
    brackets: (values.brackets ?? []).map((b) => ({ ...b })),
  });
}

function current(h) {
  return h.versions.find((v) => v.is_current) ?? h.initial;
}

function summary(v) {
  if (isProgressive.value) {
    return `${v.brackets.length} tranche(s) : ${v.brackets.map((b) => formatRatePercent(b.rate)).join(", ")}${v.ceiling != null ? ` · plafond ${formatAmount(v.ceiling, props.currency)}` : ""}`;
  }
  const rate = (r) => (isFixed.value ? formatAmount(r, props.currency) : formatRatePercent(r));
  return [
    `Employeur ${rate(v.employer_rate)}`,
    `salarié ${rate(v.employee_rate)}`,
    v.ceiling != null ? `plafond ${formatAmount(v.ceiling, props.currency)}` : null,
    v.floor != null ? `plancher ${formatAmount(v.floor, props.currency)}` : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

function formatDate(iso) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric" });
}

async function load() {
  loading.value = true;
  error.value = "";
  notice.value = "";
  try {
    history.value = await legalTaxApiService.fetchVersions(props.tax.id);
    fill(current(history.value));
  } catch (e) {
    error.value = parseApiError(e);
  } finally {
    loading.value = false;
  }
}

const blankToNull = (v) => (v === "" || v == null ? null : v);

async function submit() {
  busy.value = true;
  error.value = "";
  notice.value = "";
  try {
    const result = await legalTaxApiService.createVersion(props.tax.id, {
      effective_from: `${form.month}-01`,
      employer_rate: isProgressive.value ? 0 : fromInput(form.employer),
      employee_rate: isProgressive.value ? 0 : fromInput(form.employee),
      ceiling: blankToNull(form.ceiling),
      floor: blankToNull(form.floor),
      formula: blankToNull(form.formula),
      employer_formula: blankToNull(form.employer_formula),
      applies_if: blankToNull(form.applies_if),
      brackets: isProgressive.value ? form.brackets : [],
      legal_reference: blankToNull(form.legal_reference),
      note: blankToNull(form.note),
    });
    history.value = result.data;
    fill(current(result.data));
    if (result.locked_payrolls > 0) {
      notice.value = `${result.locked_payrolls} bulletin(s) déjà validé(s) ou payé(s) concernent cette période : ils ne sont pas recalculés. Corrigez-les par un rappel si nécessaire.`;
    }
    emit("changed");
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
    history.value = await legalTaxApiService.deleteVersion(props.tax.id, version.id);
    emit("changed");
  } catch (e) {
    error.value = parseApiError(e);
  } finally {
    busy.value = false;
  }
}

watch(
  () => [props.open, props.tax?.id],
  ([open]) => {
    if (open && props.tax) load();
  },
  { immediate: true },
);
</script>
