<template>
  <section class="mb-6 rounded-xl border border-neutral-200 bg-white p-4 shadow-sm">
    <h2 class="text-sm font-semibold text-neutral-900">{{ t("statutory.accounts.title") }}</h2>
    <p class="mt-1 max-w-3xl text-sm text-neutral-600">{{ t("statutory.accounts.subtitle") }}</p>

    <div v-if="error" class="mt-4 rounded-lg border border-error-200 bg-error-50 px-4 py-3 text-sm text-error-700" role="alert">{{ error }}</div>
    <p v-if="loading" class="mt-4 text-sm text-neutral-500">{{ t("statutory.common.loading") }}</p>

    <form v-if="settings && !loading" class="mt-4 space-y-6" @submit.prevent="save">
      <label class="block max-w-xs text-sm">
        <span class="mb-1 block font-medium text-neutral-800">{{ t("statutory.accounts.journal") }}</span>
        <input v-model="journal" type="text" maxlength="10" class="input-base w-full" :placeholder="settings.default_journal" />
      </label>

      <div>
        <h3 class="mb-2 text-sm font-medium text-neutral-800">{{ t("statutory.accounts.plan", { plan: settings.plan }) }}</h3>
        <div class="grid grid-cols-1 gap-x-6 gap-y-3 lg:grid-cols-2">
          <label v-for="a in settings.accounts" :key="a.key" class="flex items-center gap-3 text-sm">
            <span class="flex-1 text-neutral-700">{{ a.label }}</span>
            <input
              v-model="accounts[a.key]"
              type="text"
              maxlength="20"
              class="input-base w-32 font-mono"
              :placeholder="a.default"
              :data-testid="`account-${a.key}`"
            />
          </label>
        </div>
      </div>

      <div>
        <h3 class="text-sm font-medium text-neutral-800">{{ t("statutory.accounts.codes") }}</h3>
        <p class="mb-2 text-xs text-neutral-500">{{ t("statutory.accounts.codesHint") }}</p>
        <div v-for="(row, i) in codes" :key="row.id" class="mb-2 flex items-center gap-3 text-sm">
          <select v-model="row.code" required class="input-base flex-1" :aria-label="t('statutory.retro.code')">
            <option value="" disabled>{{ t("statutory.accounts.chooseCode") }}</option>
            <option v-for="c in optionsFor(row)" :key="c.code" :value="c.code">{{ c.label }} ({{ c.code }})</option>
          </select>
          <input
            v-model="row.account"
            type="text"
            required
            maxlength="20"
            class="input-base w-32 font-mono"
            :aria-label="t('statutory.accounting.account')"
            :placeholder="t('statutory.accounting.account')"
          />
          <button type="button" class="btn-outline text-xs" @click="codes.splice(i, 1)">{{ t("statutory.accounts.remove") }}</button>
        </div>
        <button type="button" class="btn-outline text-xs" @click="addCode">+ {{ t("statutory.accounts.addCode") }}</button>
      </div>

      <div class="flex gap-3 border-t border-neutral-100 pt-4">
        <button type="submit" class="btn-primary" :disabled="saving">{{ t("statutory.accounts.save") }}</button>
        <button type="button" class="btn-outline" :disabled="saving" @click="emit('close')">{{ t("statutory.common.cancel") }}</button>
      </div>
    </form>
  </section>
</template>

<script setup>
import { onMounted, reactive, ref } from "vue";
import { useI18n } from "../../../i18n/index.js";
import { parseApiError } from "../../../utils/apiErrors.js";
import { accountingSettingsApi } from "../services/statutory.api.service.js";

/** Comptes comptables propres à la société : un champ vide garde le compte du plan. */
const emit = defineEmits(["saved", "close"]);
const { t } = useI18n();

const settings = ref(null);
const journal = ref("");
const accounts = reactive({});
const codes = ref([]);
const loading = ref(false);
const saving = ref(false);
const error = ref("");
let nextId = 0;

function addCode() {
  codes.value.push({ id: nextId++, code: "", account: "" });
}

/** Rubriques encore libres, plus celle de la ligne (même si elle n'est plus au catalogue). */
function optionsFor(row) {
  const taken = new Set(codes.value.filter((r) => r !== row).map((r) => r.code));
  const list = settings.value.available_codes.filter((c) => !taken.has(c.code));
  if (row.code && !list.some((c) => c.code === row.code)) list.unshift({ code: row.code, label: row.code });
  return list;
}

async function load() {
  loading.value = true;
  error.value = "";
  try {
    settings.value = await accountingSettingsApi.show();
    journal.value = settings.value.journal ?? "";
    for (const a of settings.value.accounts) accounts[a.key] = a.number ?? "";
    codes.value = settings.value.codes.map((c) => ({ id: nextId++, ...c }));
  } catch (e) {
    error.value = parseApiError(e);
  } finally {
    loading.value = false;
  }
}

async function save() {
  saving.value = true;
  error.value = "";
  try {
    await accountingSettingsApi.update({
      journal: journal.value.trim() || null,
      accounts: Object.fromEntries(Object.entries(accounts).map(([key, number]) => [key, number.trim() || null])),
      codes: codes.value.map((c) => ({ code: c.code, account: c.account.trim() })),
    });
    emit("saved");
  } catch (e) {
    error.value = parseApiError(e);
  } finally {
    saving.value = false;
  }
}

onMounted(load);
</script>
