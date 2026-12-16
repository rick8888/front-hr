<template>
  <div v-if="modelValue" class="space-y-4">
    <div class="grid gap-4 sm:grid-cols-3">
      <label class="text-sm">
        <span class="mb-1 block font-medium text-neutral-800">Jours ouvrables par mois</span>
        <input :value="modelValue.working_days_per_month" type="number" min="1" max="31" required class="input-base w-full" @input="set('working_days_per_month', Number($event.target.value))" />
      </label>
      <label class="text-sm sm:col-span-2">
        <span class="mb-1 block font-medium text-neutral-800">Préavis (jours) : formule</span>
        <input :value="modelValue.notice_days_formula" type="text" required class="input-base w-full font-mono text-xs" @input="set('notice_days_formula', $event.target.value)" />
      </label>
    </div>
    <fieldset class="text-sm">
      <legend class="mb-1 font-medium text-neutral-800">Indemnité de préavis due en cas de</legend>
      <ReasonChecks :model-value="modelValue.notice_applies_to" @update:model-value="set('notice_applies_to', $event)" />
    </fieldset>
    <label class="block text-sm">
      <span class="mb-1 block font-medium text-neutral-800">Indemnité de licenciement (montant) : formule</span>
      <input :value="modelValue.severance_formula" type="text" required class="input-base w-full font-mono text-xs" @input="set('severance_formula', $event.target.value)" />
    </label>
    <fieldset class="text-sm">
      <legend class="mb-1 font-medium text-neutral-800">Indemnité de licenciement due en cas de</legend>
      <ReasonChecks :model-value="modelValue.severance_applies_to" @update:model-value="set('severance_applies_to', $event)" />
    </fieldset>
    <label class="flex items-center gap-2 text-sm text-neutral-800">
      <input :checked="modelValue.leave_indemnity" type="checkbox" class="rounded border-neutral-300" @change="set('leave_indemnity', $event.target.checked)" />
      Indemnité compensatrice des congés non pris
    </label>
    <label class="block text-sm">
      <span class="mb-1 block font-medium text-neutral-800">Description (base légale)</span>
      <textarea :value="modelValue.description" rows="3" class="input-base w-full" @input="set('description', $event.target.value)" />
    </label>
    <p class="text-xs text-neutral-500">
      Variables : SENIORITY_YEARS, SENIORITY_MONTHS, AVG_MONTHLY_SALARY, BASE_SALARY, DAILY_RATE, IS_EXECUTIVE.
      Fonctions : FLOOR, MIN, MAX, IF… Ex. préavis RDC : 14 + 7 * FLOOR(SENIORITY_YEARS).
    </p>
  </div>
</template>

<script setup>
import ReasonChecks from "./ReasonChecks.vue";

/** Règles de rupture d'un pays (préavis, indemnités). */
const props = defineProps({ modelValue: { type: Object, default: null } });
const emit = defineEmits(["update:modelValue"]);

function set(key, value) {
  emit("update:modelValue", { ...props.modelValue, [key]: value });
}
</script>
