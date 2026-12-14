import { defineStore } from "pinia";
import { ref, computed } from "vue";
import { taxApiService } from "../services/tax.api.service.js";
import { countryById, resolveLegalTaxCategory } from "../../../../data/legal-tax/index.js";
import { parseApiError } from "../../../../utils/apiErrors.js";

/**
 * Hub Fiscalités : LegalTax + ComplianceObligation (moteur de paie réel).
 */
export const useTaxStore = defineStore("tax", () => {
  const countries = ref([]);
  const selectedCountryId = ref(null);
  const legalTaxes = ref([]);
  const obligations = ref([]);
  const loading = ref(false);
  const saving = ref(false);
  const error = ref(null);

  const selectedCountry = computed(() =>
    countryById(countries.value, selectedCountryId.value)
  );

  const fiscalProfile = computed(() => {
    const country = selectedCountry.value;
    if (!country) return null;
    const activeTaxes = legalTaxes.value.filter((t) => t.is_active);
    return {
      country_id: country.id,
      country_code: country.code,
      country_name: country.name,
      currency: country.currency,
      locale: country.locale ?? null,
      fiscal_year_start: country.fiscal_year_start ?? "01-01",
      legal_framework: country.legal_framework ?? null,
      status: activeTaxes.length > 0 ? "active" : "inactive",
      version: null,
      last_updated: latestUpdatedAt(legalTaxes.value, obligations.value),
      source: "legal-taxes+compliance-obligations",
    };
  });

  const activeTaxesCount = computed(
    () => legalTaxes.value.filter((t) => t.is_active).length
  );
  const socialTaxesCount = computed(
    () => legalTaxes.value.filter((t) => resolveLegalTaxCategory(t) === "social" && t.is_active).length
  );
  const fiscalTaxesCount = computed(
    () => legalTaxes.value.filter((t) => resolveLegalTaxCategory(t) === "fiscal" && t.is_active).length
  );
  const progressiveScalesCount = computed(
    () => legalTaxes.value.filter((t) => t.type === "progressive" && t.is_active).length
  );
  const activeObligationsCount = computed(
    () => obligations.value.filter((o) => o.is_active).length
  );

  async function fetchCountries() {
    countries.value = await taxApiService.fetchCountries();
    if (!selectedCountryId.value && countries.value.length) {
      selectedCountryId.value = countries.value[0].id;
    }
  }

  async function fetchCountryData(countryId = selectedCountryId.value) {
    if (!countryId) return;
    loading.value = true;
    error.value = null;
    try {
      const [taxes, decls] = await Promise.all([
        taxApiService.fetchLegalTaxes(countryId),
        taxApiService.fetchObligations(countryId),
      ]);
      legalTaxes.value = taxes;
      obligations.value = decls;
      selectedCountryId.value = countryId;
    } catch (e) {
      error.value = parseApiError(e);
      legalTaxes.value = [];
      obligations.value = [];
    } finally {
      loading.value = false;
    }
  }

  async function selectCountry(countryId) {
    selectedCountryId.value = countryId;
    await fetchCountryData(countryId);
  }

  async function createLegalTax(payload) {
    saving.value = true;
    error.value = null;
    try {
      const created = await taxApiService.createLegalTax(payload);
      if (created.country_id === selectedCountryId.value) {
        legalTaxes.value.push(created);
      }
      return created;
    } catch (e) {
      error.value = parseApiError(e);
      throw e;
    } finally {
      saving.value = false;
    }
  }

  async function updateLegalTax(id, payload) {
    saving.value = true;
    error.value = null;
    try {
      const updated = await taxApiService.updateLegalTax(id, payload);
      const index = legalTaxes.value.findIndex((t) => t.id === id);
      if (index !== -1) legalTaxes.value[index] = updated;
      return updated;
    } catch (e) {
      error.value = parseApiError(e);
      throw e;
    } finally {
      saving.value = false;
    }
  }

  async function deleteLegalTax(id) {
    saving.value = true;
    error.value = null;
    try {
      await taxApiService.deleteLegalTax(id);
      legalTaxes.value = legalTaxes.value.filter((t) => t.id !== id);
    } catch (e) {
      error.value = parseApiError(e);
      throw e;
    } finally {
      saving.value = false;
    }
  }

  async function createObligation(payload) {
    saving.value = true;
    error.value = null;
    try {
      const created = await taxApiService.createObligation(payload);
      if (created.country_id === selectedCountryId.value) {
        obligations.value.push(created);
      }
      return created;
    } catch (e) {
      error.value = parseApiError(e);
      throw e;
    } finally {
      saving.value = false;
    }
  }

  async function updateObligation(id, payload) {
    saving.value = true;
    error.value = null;
    try {
      const updated = await taxApiService.updateObligation(id, payload);
      const index = obligations.value.findIndex((o) => o.id === id);
      if (index !== -1) obligations.value[index] = updated;
      return updated;
    } catch (e) {
      error.value = parseApiError(e);
      throw e;
    } finally {
      saving.value = false;
    }
  }

  async function deleteObligation(id) {
    saving.value = true;
    error.value = null;
    try {
      await taxApiService.deleteObligation(id);
      obligations.value = obligations.value.filter((o) => o.id !== id);
    } catch (e) {
      error.value = parseApiError(e);
      throw e;
    } finally {
      saving.value = false;
    }
  }

  async function init() {
    loading.value = true;
    error.value = null;
    try {
      await fetchCountries();
      if (selectedCountryId.value) {
        await fetchCountryData(selectedCountryId.value);
      }
    } catch (e) {
      error.value = parseApiError(e);
    } finally {
      loading.value = false;
    }
  }

  return {
    countries,
    selectedCountryId,
    selectedCountry,
    fiscalProfile,
    legalTaxes,
    obligations,
    loading,
    saving,
    error,
    activeTaxesCount,
    socialTaxesCount,
    fiscalTaxesCount,
    progressiveScalesCount,
    activeObligationsCount,
    fetchCountries,
    fetchCountryData,
    selectCountry,
    createLegalTax,
    updateLegalTax,
    deleteLegalTax,
    createObligation,
    updateObligation,
    deleteObligation,
    init,
  };
});

function latestUpdatedAt(taxes, obligations) {
  const stamps = [...taxes, ...obligations]
    .map((item) => item.updated_at || item.effective_from || null)
    .filter(Boolean)
    .map((value) => new Date(value).getTime())
    .filter((value) => !Number.isNaN(value));
  if (!stamps.length) return null;
  return new Date(Math.max(...stamps)).toISOString();
}
