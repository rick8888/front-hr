<template>
  <div class="space-y-8 text-sm">
    <p class="text-neutral-600">{{ t("settings.api.intro") }}</p>
    <div v-if="error" class="rounded-lg border border-error-200 bg-error-50 px-4 py-3 text-error-700" role="alert">{{ error }}</div>
    <div v-if="revealed" class="space-y-2 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-amber-900" role="status">
      <p class="font-semibold">{{ revealed.title }}</p>
      <p>{{ t("settings.api.copyOnce") }}</p>
      <div class="flex items-center gap-2">
        <code class="flex-1 break-all rounded bg-white px-2 py-1 font-mono text-xs">{{ revealed.value }}</code>
        <button type="button" class="btn-outline py-1 text-xs" @click="copy(revealed.value)">{{ copied ? t("settings.api.copied") : t("settings.api.copy") }}</button>
      </div>
    </div>
    <p v-if="!data" class="text-neutral-500">{{ t("common.loading") }}</p>

    <template v-else>
      <!-- Clés d'API -->
      <section class="space-y-3">
        <h3 class="text-base font-semibold text-neutral-900">{{ t("settings.api.keys") }}</h3>
        <ul class="divide-y divide-neutral-100 rounded-lg border border-neutral-200">
          <li v-if="!data.keys.length" class="px-4 py-3 text-neutral-500">{{ t("settings.api.noKeys") }}</li>
          <li v-for="key in data.keys" :key="key.id" class="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
            <div>
              <p class="font-medium text-neutral-900">
                {{ key.name }} <code class="ml-1 text-xs text-neutral-500">{{ key.prefix }}…</code>
                <span v-if="!key.is_active" class="ml-2 rounded bg-neutral-100 px-2 py-0.5 text-xs text-neutral-600">{{ t("settings.api.revoked") }}</span>
              </p>
              <p class="text-xs text-neutral-500">
                {{ key.scopes.map((s) => data.scopes[s] ?? s).join(" · ") }} —
                {{ key.last_used_at ? t("settings.api.lastUsed", { date: formatDate(key.last_used_at) }) : t("settings.api.neverUsed") }}
              </p>
            </div>
            <button v-if="key.is_active" type="button" class="text-xs text-error-600 hover:underline" :disabled="busy" @click="revoke(key)">{{ t("settings.api.revoke") }}</button>
          </li>
        </ul>
        <form class="flex flex-wrap items-end gap-3 rounded-lg border border-neutral-200 p-3" @submit.prevent="createKey">
          <label>
            <span class="mb-1 block text-neutral-700">{{ t("settings.api.keyName") }}</span>
            <input v-model="keyForm.name" type="text" required maxlength="80" class="input-base w-56" :placeholder="t('settings.api.keyNamePlaceholder')" />
          </label>
          <fieldset class="flex flex-wrap gap-3">
            <label v-for="(label, scope) in data.scopes" :key="scope" class="flex items-center gap-1">
              <input v-model="keyForm.scopes" type="checkbox" :value="scope" class="rounded border-neutral-300" />
              {{ label }}
            </label>
          </fieldset>
          <button type="submit" class="btn-primary" :disabled="busy || !keyForm.scopes.length">{{ t("settings.api.createKey") }}</button>
        </form>
      </section>

      <!-- Webhooks -->
      <section class="space-y-3">
        <h3 class="text-base font-semibold text-neutral-900">{{ t("settings.api.webhooks") }}</h3>
        <ul class="divide-y divide-neutral-100 rounded-lg border border-neutral-200">
          <li v-if="!data.webhooks.length" class="px-4 py-3 text-neutral-500">{{ t("settings.api.noWebhooks") }}</li>
          <li v-for="hook in data.webhooks" :key="hook.id" class="space-y-2 px-4 py-3">
            <div class="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p class="break-all font-medium text-neutral-900">{{ hook.url }}</p>
                <p class="text-xs text-neutral-500">{{ hook.events.map((e) => data.events[e] ?? e).join(" · ") }}</p>
                <p v-if="hook.last_delivery" class="text-xs" :class="hook.last_delivery.status === 'delivered' ? 'text-success-700' : 'text-error-600'">
                  {{ t(`settings.api.delivery.${hook.last_delivery.status}`) }} — {{ hook.last_delivery.event }}
                  <span v-if="hook.last_delivery.response_code">(HTTP {{ hook.last_delivery.response_code }})</span>
                </p>
              </div>
              <div class="flex gap-3 text-xs">
                <label class="flex items-center gap-1">
                  <input type="checkbox" :checked="hook.is_active" class="rounded border-neutral-300" @change="toggle(hook, $event.target.checked)" />
                  {{ t("settings.api.active") }}
                </label>
                <button type="button" class="text-secondary-600 hover:underline" :disabled="busy" @click="ping(hook)">{{ t("settings.api.test") }}</button>
                <button type="button" class="text-secondary-600 hover:underline" @click="showDeliveries(hook)">{{ t("settings.api.history") }}</button>
                <button type="button" class="text-error-600 hover:underline" :disabled="busy" @click="removeHook(hook)">{{ t("settings.api.delete") }}</button>
              </div>
            </div>
            <table v-if="deliveries[hook.id]" class="min-w-full text-xs">
              <tbody>
                <tr v-for="d in deliveries[hook.id]" :key="d.id" class="border-t border-neutral-100">
                  <td class="py-1 pr-3 text-neutral-500">{{ formatDate(d.created_at) }}</td>
                  <td class="py-1 pr-3">{{ d.event }}</td>
                  <td class="py-1 pr-3">{{ t(`settings.api.delivery.${d.status}`) }}</td>
                  <td class="py-1 pr-3">{{ d.response_code ?? "—" }}</td>
                  <td class="py-1 text-neutral-500">{{ d.attempts }} ×</td>
                </tr>
              </tbody>
            </table>
          </li>
        </ul>
        <form class="space-y-3 rounded-lg border border-neutral-200 p-3" @submit.prevent="createHook">
          <label class="block">
            <span class="mb-1 block text-neutral-700">{{ t("settings.api.url") }}</span>
            <input v-model="hookForm.url" type="url" required maxlength="500" class="input-base w-full" placeholder="https://" />
          </label>
          <fieldset class="flex flex-wrap gap-3">
            <label v-for="(label, event) in data.events" :key="event" class="flex items-center gap-1">
              <input v-model="hookForm.events" type="checkbox" :value="event" class="rounded border-neutral-300" />
              {{ label }}
            </label>
          </fieldset>
          <button type="submit" class="btn-primary" :disabled="busy || !hookForm.events.length">{{ t("settings.api.createWebhook") }}</button>
        </form>
      </section>

      <p class="text-xs text-neutral-500">{{ t("settings.api.docs") }}</p>
    </template>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from "vue";
import { useI18n } from "../../../i18n/index.js";
import { parseApiError } from "../../../utils/apiErrors.js";
import { integrationsApi } from "../services/integrations.api.service.js";

/** API ouverte (3.3) : clés d'API et webhooks de la société. */
const { t } = useI18n();
const data = ref(null);
const busy = ref(false);
const error = ref("");
const revealed = ref(null);
const copied = ref(false);
const deliveries = reactive({});
const keyForm = reactive({ name: "", scopes: [] });
const hookForm = reactive({ url: "", events: [] });

function formatDate(iso) {
  return new Date(iso).toLocaleString();
}

async function run(action) {
  busy.value = true;
  error.value = "";
  try {
    return await action();
  } catch (e) {
    error.value = parseApiError(e);
    return null;
  } finally {
    busy.value = false;
  }
}

async function load() {
  const result = await run(() => integrationsApi.overview());
  if (result) data.value = result;
}

async function createKey() {
  const result = await run(() => integrationsApi.createKey({ name: keyForm.name, scopes: keyForm.scopes }));
  if (!result) return;
  revealed.value = { title: t("settings.api.newKey", { name: result.key.name }), value: result.token };
  Object.assign(keyForm, { name: "", scopes: [] });
  await load();
}

async function revoke(key) {
  const result = await run(() => integrationsApi.revokeKey(key.id));
  if (result) data.value = result;
}

async function createHook() {
  const result = await run(() => integrationsApi.createWebhook({ url: hookForm.url, events: hookForm.events }));
  if (!result) return;
  revealed.value = { title: t("settings.api.newWebhook"), value: result.secret };
  Object.assign(hookForm, { url: "", events: [] });
  await load();
}

async function toggle(hook, active) {
  if (await run(() => integrationsApi.updateWebhook(hook.id, { is_active: active }))) await load();
}

async function ping(hook) {
  if (await run(() => integrationsApi.ping(hook.id))) {
    await load();
    await showDeliveries(hook);
  }
}

async function showDeliveries(hook) {
  const result = await run(() => integrationsApi.deliveries(hook.id));
  if (result) deliveries[hook.id] = result;
}

async function removeHook(hook) {
  const result = await run(() => integrationsApi.deleteWebhook(hook.id));
  if (result) data.value = result;
}

async function copy(value) {
  try {
    await navigator.clipboard.writeText(value);
    copied.value = true;
  } catch {
    copied.value = false;
  }
}

onMounted(load);
</script>
