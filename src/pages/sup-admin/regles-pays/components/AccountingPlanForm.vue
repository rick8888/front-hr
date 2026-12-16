<template>
  <div v-if="modelValue" class="space-y-4">
    <label class="block max-w-xs text-sm">
      <span class="mb-1 block font-medium text-neutral-800">Code journal</span>
      <input :value="modelValue.journal" type="text" maxlength="10" required class="input-base w-full" @input="set('journal', $event.target.value)" />
    </label>

    <div class="overflow-x-auto rounded-lg border border-neutral-200">
      <table class="min-w-full divide-y divide-neutral-200 text-sm">
        <thead class="bg-neutral-50 text-left text-xs font-semibold text-neutral-500">
          <tr>
            <th class="px-3 py-2">Clé</th>
            <th class="px-3 py-2">Compte</th>
            <th class="px-3 py-2">Libellé</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-neutral-100">
          <tr v-for="(account, key) in modelValue.accounts" :key="key">
            <td class="px-3 py-2 font-mono text-xs text-neutral-500">{{ key }}</td>
            <td class="px-3 py-2">
              <input :value="account.number" type="text" maxlength="20" required class="input-base w-32 font-mono" :aria-label="`Compte ${key}`" @input="setAccount(key, 'number', $event.target.value)" />
            </td>
            <td class="px-3 py-2">
              <input :value="account.label" type="text" required class="input-base w-full" :aria-label="`Libellé ${key}`" @input="setAccount(key, 'label', $event.target.value)" />
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <details class="text-sm">
      <summary class="cursor-pointer font-medium text-neutral-800">Règles d’affectation (avancé, JSON)</summary>
      <p class="mt-2 text-xs text-neutral-500">
        Rubriques → compte (earning_rules, default_earning_account) et cotisations → comptes (taxes, tax_patterns, default_tax).
        Un compte se désigne par sa clé, ou par sa racine pour une paire « _national » / « _foreign ».
      </p>
      <textarea v-model="rulesText" rows="14" spellcheck="false" class="input-base mt-2 w-full font-mono text-xs" @change="applyRules" />
      <p v-if="rulesError" class="mt-1 text-xs text-red-600">{{ rulesError }}</p>
    </details>
  </div>
</template>

<script setup>
import { ref, watch } from "vue";

/** Plan comptable de paie d'un pays : comptes éditables, règles d'affectation en JSON. */
const RULE_KEYS = ["earning_rules", "default_earning_account", "taxes", "tax_patterns", "default_tax"];
const props = defineProps({ modelValue: { type: Object, default: null } });
const emit = defineEmits(["update:modelValue"]);

const rulesText = ref("");
const rulesError = ref("");

watch(
  () => props.modelValue,
  (plan) => {
    if (!plan) return;
    rulesText.value = JSON.stringify(Object.fromEntries(RULE_KEYS.map((k) => [k, plan[k]])), null, 2);
    rulesError.value = "";
  },
  { immediate: true },
);

function set(key, value) {
  emit("update:modelValue", { ...props.modelValue, [key]: value });
}

function setAccount(key, field, value) {
  const accounts = { ...props.modelValue.accounts, [key]: { ...props.modelValue.accounts[key], [field]: value } };
  set("accounts", accounts);
}

function applyRules() {
  try {
    const rules = JSON.parse(rulesText.value);
    rulesError.value = "";
    emit("update:modelValue", { ...props.modelValue, ...Object.fromEntries(RULE_KEYS.map((k) => [k, rules[k]])) });
  } catch (e) {
    rulesError.value = `JSON invalide : ${e.message}`;
  }
}
</script>
