<template>
  <div v-if="modelValue" class="space-y-4">
    <div class="grid gap-4 sm:grid-cols-3">
      <label class="text-sm">
        <span class="mb-1 block font-medium text-neutral-800">Code du congé annuel</span>
        <input :value="modelValue.annual.code" type="text" required class="input-base w-full font-mono uppercase" @input="setAnnual('code', $event.target.value.toUpperCase())" />
      </label>
      <label class="text-sm sm:col-span-2">
        <span class="mb-1 block font-medium text-neutral-800">Libellé</span>
        <input :value="modelValue.annual.name" type="text" required class="input-base w-full" @input="setAnnual('name', $event.target.value)" />
      </label>
      <label v-for="field in NUMBERS" :key="field.key" class="text-sm">
        <span class="mb-1 block font-medium text-neutral-800">{{ field.label }}</span>
        <input :value="modelValue.annual[field.key]" type="number" :step="field.step" min="0" required class="input-base w-full" @input="setAnnual(field.key, Number($event.target.value))" />
      </label>
    </div>
    <div class="flex flex-wrap gap-6 text-sm text-neutral-800">
      <label class="flex items-center gap-2">
        <input :checked="modelValue.annual.allow_carry_forward" type="checkbox" class="rounded border-neutral-300" @change="setAnnual('allow_carry_forward', $event.target.checked)" />
        Report autorisé
      </label>
      <label class="flex items-center gap-2">
        <input :checked="modelValue.annual.allow_encashment" type="checkbox" class="rounded border-neutral-300" @change="setAnnual('allow_encashment', $event.target.checked)" />
        Indemnisable à la sortie
      </label>
    </div>

    <fieldset class="space-y-2 text-sm">
      <legend class="mb-1 font-medium text-neutral-800">Autres congés légaux (types créés dans chaque société)</legend>
      <div v-for="(type, index) in modelValue.other_types" :key="index" class="flex flex-wrap items-center gap-2">
        <input :value="type.code" type="text" required class="input-base w-48 font-mono uppercase" aria-label="Code" @input="setType(index, 'code', $event.target.value.toUpperCase())" />
        <input :value="type.name" type="text" required class="input-base min-w-[16rem] flex-1" aria-label="Libellé" @input="setType(index, 'name', $event.target.value)" />
        <label class="flex items-center gap-1 text-xs">
          <input :checked="type.proof_required" type="checkbox" class="rounded border-neutral-300" @change="setType(index, 'proof_required', $event.target.checked)" />
          Justificatif
        </label>
        <button type="button" class="text-xs text-red-600 hover:text-red-800" @click="removeType(index)">Retirer</button>
      </div>
      <button type="button" class="text-sm font-medium text-primary-600 hover:text-primary-800" @click="addType">+ Ajouter un type</button>
    </fieldset>

    <label class="block text-sm">
      <span class="mb-1 block font-medium text-neutral-800">Description (base légale)</span>
      <textarea :value="modelValue.description" rows="3" class="input-base w-full" @input="emit('update:modelValue', { ...modelValue, description: $event.target.value })" />
    </label>
  </div>
</template>

<script setup>
/** Congés légaux d'un pays : droit annuel et types de congés à créer. */
const NUMBERS = [
  { key: "days_per_month", label: "Jours par mois de service", step: "0.25" },
  { key: "minor_days_per_month", label: "Jours par mois (jeunes travailleurs)", step: "0.25" },
  { key: "minor_age", label: "Jeunes travailleurs : moins de (ans)", step: "1" },
  { key: "seniority_every_years", label: "Majoration toutes les (années d’ancienneté)", step: "1" },
  { key: "seniority_extra_days", label: "Jours ajoutés par période", step: "0.5" },
];
const props = defineProps({ modelValue: { type: Object, default: null } });
const emit = defineEmits(["update:modelValue"]);

function setAnnual(key, value) {
  emit("update:modelValue", { ...props.modelValue, annual: { ...props.modelValue.annual, [key]: value } });
}

function setTypes(types) {
  emit("update:modelValue", { ...props.modelValue, other_types: types });
}

function setType(index, key, value) {
  setTypes(props.modelValue.other_types.map((t, i) => (i === index ? { ...t, [key]: value } : t)));
}

function addType() {
  setTypes([...props.modelValue.other_types, { code: "", name: "", proof_required: true }]);
}

function removeType(index) {
  setTypes(props.modelValue.other_types.filter((_, i) => i !== index));
}
</script>
