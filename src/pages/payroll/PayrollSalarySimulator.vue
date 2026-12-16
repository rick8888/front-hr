<template>
  <div class="mx-auto max-w-7xl px-4 py-4 sm:px-8 sm:py-6">
    <div class="mb-6">
      <h1 class="text-xl font-semibold text-neutral-900 tracking-tight">{{ t("statutory.simulator.title") }}</h1>
      <p class="mt-1 max-w-3xl text-sm text-neutral-600">{{ t("statutory.simulator.subtitle") }}</p>
    </div>

    <div class="grid grid-cols-1 gap-6 lg:grid-cols-5">
      <form class="space-y-4 rounded-xl border border-neutral-200 bg-white p-4 shadow-sm lg:col-span-2" @submit.prevent="simulate">
        <div class="grid grid-cols-2 gap-2 rounded-lg bg-neutral-100 p-1">
          <button
            v-for="m in MODES"
            :key="m"
            type="button"
            class="rounded-md px-3 py-2 text-sm font-medium"
            :class="form.mode === m ? 'bg-white text-secondary-700 shadow-sm' : 'text-neutral-600'"
            @click="form.mode = m"
          >
            {{ t(`statutory.simulator.mode.${m}`) }}
          </button>
        </div>

        <div class="grid grid-cols-3 gap-3">
          <label class="col-span-2 text-sm">
            <span class="mb-1 block font-medium text-neutral-800">
              {{ t(form.mode === "net_to_gross" ? "statutory.simulator.targetNet" : "statutory.simulator.baseSalary") }}
            </span>
            <input v-model.number="form.amount" type="number" min="0" step="0.01" required class="input-base w-full" />
          </label>
          <label class="text-sm">
            <span class="mb-1 block font-medium text-neutral-800">{{ t("statutory.simulator.currency") }}</span>
            <select v-model="form.currency" class="input-base w-full">
              <option v-for="c in CURRENCIES" :key="c" :value="c">{{ c }}</option>
            </select>
          </label>
        </div>

        <div class="grid grid-cols-3 gap-3">
          <label class="text-sm">
            <span class="mb-1 block font-medium text-neutral-800">{{ t("statutory.common.period") }}</span>
            <input v-model="form.period" type="month" required class="input-base w-full" />
          </label>
          <label class="text-sm">
            <span class="mb-1 block font-medium text-neutral-800">{{ t("statutory.simulator.dependents") }}</span>
            <input v-model.number="form.dependents" type="number" min="0" max="20" class="input-base w-full" />
          </label>
          <label class="text-sm">
            <span class="mb-1 block font-medium text-neutral-800">{{ t("statutory.simulator.seniority") }}</span>
            <input v-model.number="form.seniority_years" type="number" min="0" max="60" step="0.5" class="input-base w-full" />
          </label>
        </div>

        <label class="inline-flex items-center gap-2 text-sm text-neutral-800">
          <input v-model="form.is_expatriate" type="checkbox" class="rounded border-neutral-300" />
          {{ t("statutory.simulator.expatriate") }}
        </label>

        <fieldset v-if="components.length" class="space-y-2">
          <legend class="mb-1 text-sm font-medium text-neutral-800">{{ t("statutory.simulator.components") }}</legend>
          <div v-for="c in components" :key="c.id" class="flex items-center gap-3 text-sm">
            <label class="inline-flex flex-1 items-center gap-2">
              <input v-model="selection[c.id].enabled" type="checkbox" class="rounded border-neutral-300" />
              <span>{{ c.name }}</span>
              <span class="text-xs text-neutral-500">{{ c.is_taxable ? t("statutory.simulator.taxable") : t("statutory.simulator.nonTaxable") }}</span>
            </label>
            <input
              v-model.number="selection[c.id].value"
              type="number"
              min="0"
              step="any"
              class="input-base w-32"
              :disabled="!selection[c.id].enabled"
              :placeholder="c.calculation_type === 'percent' ? '' : t('statutory.simulator.defaultValue', { value: money(c.default_value) })"
              :title="c.calculation_type === 'percent' ? t('statutory.simulator.rateHint') : t('statutory.simulator.amountHint', { currency: form.currency })"
            />
            <span class="w-6 text-xs text-neutral-500">{{ c.calculation_type === "percent" ? "%" : "" }}</span>
          </div>
        </fieldset>

        <button type="submit" class="btn-primary w-full" :disabled="busy">{{ t("statutory.simulator.run") }}</button>
      </form>

      <section class="space-y-4 lg:col-span-3">
        <div v-if="error" class="rounded-lg border border-error-200 bg-error-50 px-4 py-3 text-sm text-error-700">{{ error }}</div>
        <p v-if="busy" class="text-sm text-neutral-500">{{ t("statutory.common.loading") }}</p>
        <p v-if="!result && !busy" class="rounded-xl border border-dashed border-neutral-300 p-8 text-center text-sm text-neutral-500">
          {{ t("statutory.simulator.empty") }}
        </p>

        <template v-if="result && !busy">
          <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div class="rounded-xl border border-neutral-200 bg-white p-4 shadow-sm">
              <p class="text-xs uppercase text-neutral-500">{{ t("statutory.simulator.baseSalary") }}</p>
              <p class="mt-1 text-xl font-bold text-neutral-900">{{ money(result.base_salary) }} {{ result.contract_currency }}</p>
            </div>
            <div class="rounded-xl border border-secondary-200 bg-secondary-50 p-4 shadow-sm">
              <p class="text-xs uppercase text-secondary-700">{{ t("statutory.simulator.netPaid") }}</p>
              <p class="mt-1 text-xl font-bold text-secondary-800">{{ money(result.net_payment) }} {{ result.contract_currency }}</p>
            </div>
            <div class="rounded-xl border border-neutral-200 bg-white p-4 shadow-sm">
              <p class="text-xs uppercase text-neutral-500">{{ t("statutory.simulator.employerCost") }}</p>
              <p class="mt-1 text-xl font-bold text-neutral-900">{{ money(result.employer_cost_contract) }} {{ result.contract_currency }}</p>
            </div>
          </div>
          <p v-if="result.contract_currency !== result.fiscal_currency" class="text-xs text-neutral-500">
            {{ t("statutory.simulator.rate", { rate: money(result.exchange_rate), from: result.contract_currency, to: result.fiscal_currency }) }}
          </p>

          <div class="overflow-x-auto rounded-xl border border-neutral-200 bg-white shadow-sm">
            <table class="min-w-full divide-y divide-neutral-200 text-sm">
              <thead class="bg-neutral-50 text-left text-xs font-semibold uppercase text-neutral-500">
                <tr>
                  <th class="px-4 py-2">{{ t("statutory.retro.code") }}</th>
                  <th class="px-4 py-2 text-right">{{ t("statutory.simulator.employee") }} ({{ result.fiscal_currency }})</th>
                  <th class="px-4 py-2 text-right">{{ t("statutory.simulator.employer") }} ({{ result.fiscal_currency }})</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-neutral-100">
                <tr v-for="line in visibleLines" :key="`${line.kind}-${line.code}`">
                  <td class="px-4 py-2">{{ line.label }} <span class="font-mono text-xs text-neutral-400">{{ line.code }}</span></td>
                  <td class="px-4 py-2 text-right tabular-nums" :class="line.type === 'deduction' ? 'text-error-700' : ''">
                    {{ line.kind === "tax_employer" ? "" : (line.type === "deduction" ? "− " : "") + money(line.amount) }}
                  </td>
                  <td class="px-4 py-2 text-right tabular-nums text-neutral-600">{{ line.kind === "tax_employer" ? money(line.amount) : "" }}</td>
                </tr>
              </tbody>
              <tfoot class="bg-neutral-50 font-semibold">
                <tr>
                  <td class="px-4 py-2">{{ t("statutory.simulator.gross") }}</td>
                  <td class="px-4 py-2 text-right tabular-nums">{{ money(result.summary.gross) }}</td>
                  <td></td>
                </tr>
                <tr>
                  <td class="px-4 py-2">{{ t("statutory.simulator.net") }}</td>
                  <td class="px-4 py-2 text-right tabular-nums">{{ money(result.summary.net) }}</td>
                  <td class="px-4 py-2 text-right tabular-nums">{{ money(result.summary.total_employer_charges) }}</td>
                </tr>
              </tfoot>
            </table>
          </div>
          <ul class="list-disc pl-5 text-xs text-neutral-500">
            <li v-for="n in result.notes" :key="n">{{ n }}</li>
          </ul>

          <form class="space-y-3 rounded-xl border border-neutral-200 bg-white p-4 shadow-sm" @submit.prevent="downloadPdf">
            <h2 class="text-sm font-semibold text-neutral-900">{{ t("statutory.simPdf.title") }}</h2>
            <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label class="text-sm">
                <span class="mb-1 block font-medium text-neutral-800">{{ t("statutory.simPdf.candidate") }}</span>
                <input v-model="pdf.candidate_name" type="text" maxlength="160" class="input-base w-full" />
              </label>
              <label class="text-sm">
                <span class="mb-1 block font-medium text-neutral-800">{{ t("statutory.simPdf.jobTitle") }}</span>
                <input v-model="pdf.job_title" type="text" maxlength="160" class="input-base w-full" />
              </label>
            </div>
            <label class="flex items-center gap-2 text-sm text-neutral-800">
              <input v-model="pdf.show_employer_cost" type="checkbox" class="rounded border-neutral-300" />
              {{ t("statutory.simPdf.employerCost") }}
            </label>
            <div class="flex flex-wrap gap-3">
              <button type="submit" class="btn-primary" :disabled="downloading">
                {{ downloading ? t("statutory.common.loading") : t("statutory.simPdf.download") }}
              </button>
              <button type="button" class="btn-outline" :disabled="!canKeep" @click="keepScenario">
                {{ t("statutory.compare.keep") }}
              </button>
            </div>
          </form>
        </template>

        <SimulationComparison :scenarios="scenarios" @remove="removeScenario" />
      </section>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref, shallowRef } from "vue";
import { useI18n } from "../../i18n/index.js";
import { parseApiError } from "../../utils/apiErrors.js";
import SimulationComparison from "./components/SimulationComparison.vue";
import { simulatorApi } from "./services/statutory.api.service.js";

const { t } = useI18n();

const MODES = ["gross_to_net", "net_to_gross"];
const CURRENCIES = ["CDF", "USD"];

const now = new Date();
const form = reactive({
  mode: "net_to_gross",
  amount: 1000,
  currency: "USD",
  period: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`,
  dependents: 0,
  seniority_years: 0,
  is_expatriate: false,
});
const components = ref([]);
const selection = reactive({});
// shallowRef : un scénario gardé est reconnu par identité.
const result = shallowRef(null);
const busy = ref(false);
const error = ref("");

/** Hypothèses de la simulation affichée : le formulaire peut avoir changé depuis. */
const simulated = ref(null);
const pdf = reactive({ candidate_name: "", job_title: "", show_employer_cost: false });
const downloading = ref(false);

const MAX_SCENARIOS = 4;
const scenarios = shallowRef([]);
const canKeep = computed(() => scenarios.value.length < MAX_SCENARIOS && !scenarios.value.some((s) => s.result === result.value));
let nextScenarioId = 1;

function keepScenario() {
  const ids = new Set(simulated.value.components.map((c) => c.id));
  scenarios.value = [
    ...scenarios.value,
    {
      id: nextScenarioId++,
      input: simulated.value,
      result: result.value,
      componentNames: components.value.filter((c) => ids.has(c.id)).map((c) => c.name),
    },
  ];
}

function removeScenario(id) {
  scenarios.value = scenarios.value.filter((s) => s.id !== id);
}

async function downloadPdf() {
  downloading.value = true;
  error.value = "";
  try {
    await simulatorApi.downloadPdf({
      ...simulated.value,
      candidate_name: pdf.candidate_name.trim() || null,
      job_title: pdf.job_title.trim() || null,
      show_employer_cost: pdf.show_employer_cost,
    });
  } catch (e) {
    error.value = parseApiError(e);
  } finally {
    downloading.value = false;
  }
}

const visibleLines = computed(() => (result.value?.lines || []).filter((l) => l.kind !== "summary" && Number(l.amount) !== 0));

function money(value) {
  return Number(value || 0).toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

async function loadComponents() {
  try {
    components.value = await simulatorApi.components();
    for (const c of components.value) {
      selection[c.id] = {
        enabled: false,
        // Montant fixe : vide = valeur du catalogue (devise fiscale) ; saisi = devise du contrat.
        value: c.calculation_type === "percent" ? Math.round(c.default_value * 10000) / 100 : null,
      };
    }
  } catch (e) {
    error.value = parseApiError(e);
  }
}

async function simulate() {
  busy.value = true;
  error.value = "";
  try {
    const picked = components.value
      .filter((c) => selection[c.id]?.enabled)
      .map((c) => {
        const value = selection[c.id].value;
        if (value === "" || value === null || value === undefined) return { id: c.id };
        return c.calculation_type === "percent" ? { id: c.id, rate: Number(value) / 100 } : { id: c.id, amount: Number(value) };
      });
    const payload = { ...form, components: picked };
    result.value = await simulatorApi.simulate(payload);
    simulated.value = payload;
  } catch (e) {
    result.value = null;
    error.value = parseApiError(e);
  } finally {
    busy.value = false;
  }
}

onMounted(loadComponents);
</script>
