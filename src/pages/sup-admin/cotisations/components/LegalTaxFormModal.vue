<template>
  <Modal
    :model-value="open"
    :title="isEdit ? `Modifier — ${tax?.code}` : 'Nouvelle cotisation légale'"
    size="xl"
    hide-footer
    @update:model-value="$emit('update:open', $event)"
  >
    <form v-if="open" class="space-y-5" @submit.prevent="submit">
      <p v-if="isEdit" class="rounded-lg border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-900">
        Modifier la fiche corrige les valeurs d’origine<span v-if="tax?.versions_count"> (mois antérieurs à la première version datée)</span>.
        Pour un changement de loi, utilisez plutôt le bouton « Versions » : les mois passés gardent leurs valeurs.
      </p>
      <div v-if="correctionMessage" class="space-y-2 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900" role="alert">
        <p>{{ correctionMessage }}</p>
        <label class="block">
          <span class="mb-1 block font-medium">Motif de la correction <span class="text-red-500">*</span></span>
          <textarea v-model="form.correction_reason" rows="2" maxlength="500" class="input-base w-full" placeholder="Ex. taux saisi par erreur à 5,5 % au lieu de 5 %" />
        </label>
      </div>
      <p v-if="serverError" class="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{{ serverError }}</p>
      <div class="grid gap-4 sm:grid-cols-2">
        <div>
          <label class="mb-1 block text-sm font-medium text-neutral-800">
            Pays <span class="text-red-500">*</span>
          </label>
          <select v-model.number="form.country_id" class="input-base w-full text-sm" :disabled="isEdit">
            <option v-for="c in countries" :key="c.id" :value="c.id">
              {{ c.name }} ({{ c.code }})
            </option>
          </select>
        </div>
        <div>
          <label class="mb-1 block text-sm font-medium text-neutral-800">
            Code <span class="text-red-500">*</span>
          </label>
          <input v-model="form.code" type="text" class="input-base w-full font-mono text-sm uppercase" />
          <p v-if="errors.code" class="mt-1 text-xs text-red-600">{{ errors.code }}</p>
        </div>
        <div class="sm:col-span-2">
          <label class="mb-1 block text-sm font-medium text-neutral-800">
            Libellé <span class="text-red-500">*</span>
          </label>
          <input v-model="form.name" type="text" class="input-base w-full text-sm" />
          <p v-if="errors.name" class="mt-1 text-xs text-red-600">{{ errors.name }}</p>
        </div>
        <div class="sm:col-span-2">
          <label class="mb-1 block text-sm font-medium text-neutral-800">Description</label>
          <textarea v-model="form.description" rows="2" class="input-base w-full resize-y text-sm" />
        </div>
        <div>
          <label class="mb-1 block text-sm font-medium text-neutral-800">Nature</label>
          <select v-model="form.category" class="input-base w-full text-sm">
            <option v-for="(label, key) in categoryLabels" :key="key" :value="key">{{ label }}</option>
          </select>
        </div>
        <div>
          <label class="mb-1 block text-sm font-medium text-neutral-800">Mode de calcul</label>
          <select v-model="form.type" class="input-base w-full text-sm">
            <option v-for="(label, key) in typeLabels" :key="key" :value="key">{{ label }}</option>
          </select>
        </div>
        <div>
          <label class="mb-1 block text-sm font-medium text-neutral-800">Base de calcul</label>
          <select v-model="form.base_target" class="input-base w-full text-sm">
            <option v-for="(label, key) in baseLabels" :key="key" :value="key">{{ label }}</option>
          </select>
        </div>
        <div>
          <label class="mb-1 block text-sm font-medium text-neutral-800">Séquence</label>
          <input v-model.number="form.sequence" type="number" min="0" class="input-base w-full text-sm" />
        </div>
        <div class="flex items-end gap-4">
          <label class="flex items-center gap-2 text-sm text-neutral-800">
            <input v-model="form.is_active" type="checkbox" class="rounded border-neutral-300" />
            Active
          </label>
          <label class="flex items-center gap-2 text-sm text-neutral-800">
            <input v-model="form.reduces_taxable" type="checkbox" class="rounded border-neutral-300" />
            Réduit l'imposable
          </label>
        </div>
        <div>
          <label class="mb-1 block text-sm font-medium text-neutral-800">Date d'effet</label>
          <input v-model="form.effective_from" type="date" class="input-base w-full text-sm" />
        </div>
        <div>
          <label class="mb-1 block text-sm font-medium text-neutral-800">Date de fin</label>
          <input v-model="form.effective_to" type="date" class="input-base w-full text-sm" />
        </div>
      </div>

      <template v-if="form.type === 'percent'">
        <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label class="mb-1 block text-sm font-medium text-neutral-800">Taux employeur (%)</label>
            <input v-model.number="form.employer_rate_pct" type="number" min="0" max="100" step="0.0001" class="input-base w-full text-sm" />
          </div>
          <div>
            <label class="mb-1 block text-sm font-medium text-neutral-800">Taux salarié (%)</label>
            <input v-model.number="form.employee_rate_pct" type="number" min="0" max="100" step="0.0001" class="input-base w-full text-sm" />
          </div>
          <div>
            <label class="mb-1 block text-sm font-medium text-neutral-800">Plafond ({{ currency }})</label>
            <input v-model.number="form.ceiling" type="number" min="0" class="input-base w-full text-sm" placeholder="Sans plafond" />
          </div>
          <div>
            <label class="mb-1 block text-sm font-medium text-neutral-800">Plancher ({{ currency }})</label>
            <input v-model.number="form.floor" type="number" min="0" class="input-base w-full text-sm" placeholder="—" />
          </div>
        </div>
      </template>

      <template v-else-if="form.type === 'fixed'">
        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label class="mb-1 block text-sm font-medium text-neutral-800">Montant employeur ({{ currency }})</label>
            <input v-model.number="form.employer_rate" type="number" min="0" step="0.01" class="input-base w-full text-sm" />
          </div>
          <div>
            <label class="mb-1 block text-sm font-medium text-neutral-800">Montant salarié ({{ currency }})</label>
            <input v-model.number="form.employee_rate" type="number" min="0" step="0.01" class="input-base w-full text-sm" />
          </div>
        </div>
      </template>

      <template v-else-if="form.type === 'formula'">
        <div>
          <label class="mb-1 block text-sm font-medium text-neutral-800">Formule</label>
          <textarea
            v-model="form.formula"
            rows="3"
            class="input-base w-full resize-y font-mono text-sm"
            placeholder="Ex. : BASE * 0.05"
          />
          <p v-if="errors.formula" class="mt-1 text-xs text-red-600">{{ errors.formula }}</p>
        </div>
        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label class="mb-1 block text-sm font-medium text-neutral-800">Taux employeur (fallback)</label>
            <input v-model.number="form.employer_rate_pct" type="number" min="0" step="0.0001" class="input-base w-full text-sm" />
          </div>
          <div>
            <label class="mb-1 block text-sm font-medium text-neutral-800">Taux salarié (fallback)</label>
            <input v-model.number="form.employee_rate_pct" type="number" min="0" step="0.0001" class="input-base w-full text-sm" />
          </div>
        </div>
      </template>

      <div v-if="form.type === 'progressive'">
        <label class="mb-1 block text-sm font-medium text-neutral-800">
          Ajustement facultatif du montant calculé
        </label>
        <textarea
          v-model="form.formula"
          rows="2"
          class="input-base w-full resize-y font-mono text-sm"
          placeholder="Ex. : MIN(TAX_AMOUNT, BASE * 0.3)"
        />
        <p class="mt-1 text-xs text-neutral-500">
          Variables disponibles : BASE (assiette plafonnée), TAX_AMOUNT (impôt progressif calculé),
          DEPENDENTS (personnes à charge). Ex. RDC :
          <code>MIN(TAX_AMOUNT, BASE * 0.3) * (1 - 0.02 * MIN(DEPENDENTS, 9))</code>
        </p>
        <p v-if="errors.formula" class="mt-1 text-xs text-red-600">{{ errors.formula }}</p>
      </div>

      <div v-if="form.type === 'percent' || form.type === 'formula'">
        <label class="mb-1 block text-sm font-medium text-neutral-800">
          Part employeur par formule (facultatif)
        </label>
        <textarea
          v-model="form.employer_formula"
          rows="2"
          class="input-base w-full resize-y font-mono text-sm"
          placeholder="Ex. INPP : BASE * IF(HEADCOUNT <= 50, 0.03, IF(HEADCOUNT <= 300, 0.02, 0.01))"
        />
        <p class="mt-1 text-xs text-neutral-500">
          Remplace le taux employeur. Variables : BASE, EMPLOYER_RATE, HEADCOUNT (effectif),
          IS_EXPAT, SENIORITY_MONTHS, DEPENDENTS.
        </p>
        <p v-if="errors.employer_formula" class="mt-1 text-xs text-red-600">{{ errors.employer_formula }}</p>
      </div>

      <div>
        <label class="mb-1 block text-sm font-medium text-neutral-800">
          Condition d'application (facultatif)
        </label>
        <input
          v-model="form.applies_if"
          type="text"
          class="input-base w-full font-mono text-sm"
          placeholder="Ex. IERE : IS_EXPAT"
        />
        <p class="mt-1 text-xs text-neutral-500">
          La cotisation n'est appliquée que si l'expression est vraie (≠ 0). Vide : toujours appliquée.
        </p>
        <p v-if="errors.applies_if" class="mt-1 text-xs text-red-600">{{ errors.applies_if }}</p>
      </div>

      <TaxBracketsEditor
        v-if="form.type === 'progressive'"
        v-model="form.brackets"
        :currency="currency"
      />
      <p v-if="errors.brackets" class="text-xs text-red-600">{{ errors.brackets }}</p>
    </form>

    <template #footer>
      <div class="flex justify-end gap-3 border-t border-neutral-200 px-6 py-4">
        <button type="button" class="btn-outline" :disabled="disabled" @click="$emit('update:open', false)">
          Annuler
        </button>
        <button type="button" class="btn-primary" :disabled="disabled" @click="submit">
          {{ isEdit ? "Enregistrer" : "Créer" }}
        </button>
      </div>
    </template>
  </Modal>
</template>

<script setup>
import { computed, reactive, ref, watch } from "vue";
import Modal from "../../../../components/common/Modal.vue";
import TaxBracketsEditor from "./TaxBracketsEditor.vue";
import { parseApiError } from "../../../../utils/apiErrors.js";
import {
  LEGAL_TAX_TYPE_LABELS,
  LEGAL_TAX_CATEGORY_LABELS,
  BASE_TARGET_LABELS,
  countryById,
  resolveLegalTaxCategory,
} from "../../../../data/legal-tax/index.js";

const props = defineProps({
  open: { type: Boolean, default: false },
  tax: { type: Object, default: null },
  countries: { type: Array, default: () => [] },
  defaultCountryId: { type: Number, default: null },
  disabled: { type: Boolean, default: false },
  /** Enregistre et renvoie une promesse : la fenêtre ne se ferme qu'en cas de succès. */
  saveHandler: { type: Function, required: true },
});

const emit = defineEmits(["update:open"]);

const typeLabels = LEGAL_TAX_TYPE_LABELS;
const categoryLabels = LEGAL_TAX_CATEGORY_LABELS;
const baseLabels = BASE_TARGET_LABELS;
const isEdit = computed(() => !!props.tax?.id);
const errors = ref({});
const serverError = ref("");
const correctionMessage = ref("");

const currency = computed(() => {
  const country = countryById(props.countries, form.country_id);
  return country?.currency ?? "EUR";
});

const form = reactive({
  country_id: null,
  code: "",
  name: "",
  description: "",
  category: "social",
  type: "percent",
  base_target: "GROSS",
  employer_rate_pct: 0,
  employee_rate_pct: 0,
  employer_rate: 0,
  employee_rate: 0,
  ceiling: null,
  floor: null,
  formula: "",
  employer_formula: "",
  applies_if: "",
  reduces_taxable: false,
  is_active: true,
  sequence: 100,
  effective_from: "",
  effective_to: "",
  brackets: [],
  correction_reason: "",
});

watch(
  () => props.open,
  (isOpen) => {
    if (!isOpen) return;
    errors.value = {};
    serverError.value = "";
    correctionMessage.value = "";
    form.correction_reason = "";
    if (props.tax) {
      Object.assign(form, {
        country_id: props.tax.country_id,
        code: props.tax.code ?? "",
        name: props.tax.name ?? "",
        description: props.tax.description ?? "",
        category: resolveLegalTaxCategory(props.tax),
        type: props.tax.type ?? "percent",
        base_target: props.tax.base_target ?? "GROSS",
        employer_rate_pct: (props.tax.employer_rate ?? 0) * 100,
        employee_rate_pct: (props.tax.employee_rate ?? 0) * 100,
        employer_rate: props.tax.employer_rate ?? 0,
        employee_rate: props.tax.employee_rate ?? 0,
        ceiling: props.tax.ceiling,
        floor: props.tax.floor,
        formula: props.tax.formula ?? "",
        employer_formula: props.tax.employer_formula ?? "",
        applies_if: props.tax.applies_if ?? "",
        reduces_taxable: !!props.tax.reduces_taxable,
        is_active: props.tax.is_active !== false,
        sequence: props.tax.sequence ?? 100,
        effective_from: props.tax.effective_from ?? "",
        effective_to: props.tax.effective_to ?? "",
        brackets: props.tax.brackets?.length
          ? JSON.parse(JSON.stringify(props.tax.brackets))
          : [],
      });
    } else {
      Object.assign(form, {
        country_id: props.defaultCountryId ?? props.countries[0]?.id ?? null,
        code: "",
        name: "",
        description: "",
        category: "social",
        type: "percent",
        base_target: "GROSS",
        employer_rate_pct: 0,
        employee_rate_pct: 0,
        employer_rate: 0,
        employee_rate: 0,
        ceiling: null,
        floor: null,
        formula: "",
        employer_formula: "",
        applies_if: "",
        reduces_taxable: false,
        is_active: true,
        sequence: 100,
        effective_from: "",
        effective_to: "",
        brackets: [],
      });
    }
  }
);

function validate() {
  const e = {};
  if (!form.code?.trim()) e.code = "Le code est requis.";
  if (!form.name?.trim()) e.name = "Le libellé est requis.";
  if (form.type === "formula" && !form.formula?.trim()) e.formula = "La formule est requise.";
  if (form.type === "progressive" && !form.brackets.length) {
    e.brackets = "Ajoutez au moins une tranche pour un barème progressif.";
  }
  errors.value = e;
  return Object.keys(e).length === 0;
}

function buildPayload() {
  const employerRate =
    form.type === "percent" || form.type === "formula"
      ? (form.employer_rate_pct ?? 0) / 100
      : form.employer_rate ?? 0;
  const employeeRate =
    form.type === "percent" || form.type === "formula"
      ? (form.employee_rate_pct ?? 0) / 100
      : form.employee_rate ?? 0;

  return {
    country_id: form.country_id,
    code: form.code.trim(),
    name: form.name.trim(),
    description: form.description.trim(),
    category: form.category,
    type: form.type,
    base_target: form.base_target,
    employer_rate: employerRate,
    employee_rate: employeeRate,
    ceiling: form.ceiling || null,
    floor: form.floor || null,
    formula:
      form.type === "formula"
        ? form.formula.trim()
        : form.type === "progressive"
          ? form.formula.trim() || null
          : null,
    employer_formula:
      form.type === "percent" || form.type === "formula"
        ? form.employer_formula?.trim() || null
        : null,
    applies_if: form.applies_if?.trim() || null,
    reduces_taxable: form.reduces_taxable,
    is_active: form.is_active,
    sequence: form.sequence,
    effective_from: form.effective_from || null,
    effective_to: form.effective_to || null,
    brackets: form.type === "progressive" ? form.brackets : [],
    ...(form.correction_reason.trim() ? { correction_reason: form.correction_reason.trim() } : {}),
  };
}

async function submit() {
  if (!validate()) return;
  serverError.value = "";
  try {
    await props.saveHandler(buildPayload());
    emit("update:open", false);
  } catch (e) {
    const fieldErrors = e?.response?.data?.errors ?? {};
    if (fieldErrors.correction_reason) {
      correctionMessage.value = [fieldErrors.correction_reason].flat().join(" ");
    } else {
      serverError.value = parseApiError(e);
    }
  }
}
</script>
