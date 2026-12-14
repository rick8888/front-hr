import { companiesApiService } from "../../entreprises/services/companies.api.service.js";
import { legalTaxApiService } from "../../cotisations/services/legal-tax.api.service.js";
import { complianceObligationApiService } from "../../declarations/services/compliance-obligation.api.service.js";

/**
 * Facade Fiscalités — source de vérité = APIs HR.
 * Plus de seed JSON ni de persistance platform-settings/fiscal.
 */
export const taxApiService = {
  fetchCountries() {
    return companiesApiService.fetchCountries();
  },

  fetchLegalTaxes(countryId) {
    return legalTaxApiService.fetchLegalTaxes({
      country_id: countryId || undefined,
      per_page: 200,
    });
  },

  createLegalTax(payload) {
    return legalTaxApiService.createLegalTax(payload);
  },

  updateLegalTax(id, payload) {
    return legalTaxApiService.updateLegalTax(id, payload);
  },

  deleteLegalTax(id) {
    return legalTaxApiService.deleteLegalTax(id);
  },

  fetchObligations(countryId) {
    return complianceObligationApiService.fetchObligations({
      country_id: countryId || undefined,
      per_page: 200,
    });
  },

  createObligation(payload) {
    return complianceObligationApiService.createObligation(payload);
  },

  updateObligation(id, payload) {
    return complianceObligationApiService.updateObligation(id, payload);
  },

  deleteObligation(id) {
    return complianceObligationApiService.deleteObligation(id);
  },
};
