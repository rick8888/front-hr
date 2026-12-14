import { ref } from "vue";
import { tenantProfileApiService } from "../pages/tenant/services/tenant-profile.api.service.js";
import { t } from "../i18n/index.js";

export function emptyProfileForm() {
  return {
    companyName: "",
    email: "",
    phone: "",
    website: "",
    taxId: "",
    cnssAffiliationNumber: "",
    cnssCityCode: "",
    streetAddress: "",
    city: "",
    state: "",
    country: "",
    countryCode: "",
    postalCode: "",
    accountStatus: "",
    memberSince: "",
    subdomain: "",
  };
}

function mapProfileToForm(apiProfile) {
  if (!apiProfile) return emptyProfileForm();

  return {
    companyName: apiProfile.company_name ?? "",
    email: apiProfile.email ?? "",
    phone: apiProfile.phone ?? "",
    website: apiProfile.website ?? "",
    taxId: apiProfile.tax_id ?? "",
    cnssAffiliationNumber: apiProfile.cnss_affiliation_number ?? "",
    cnssCityCode: apiProfile.cnss_city_code ?? "",
    streetAddress: apiProfile.address?.street ?? "",
    city: apiProfile.address?.city ?? "",
    state: apiProfile.address?.state ?? "",
    country: apiProfile.country ?? "",
    countryCode: apiProfile.country_code ?? "",
    postalCode: apiProfile.address?.postal_code ?? "",
    accountStatus: apiProfile.account_status ?? "",
    memberSince: apiProfile.member_since ?? "",
    subdomain: apiProfile.subdomain ?? "",
  };
}

function mapFormToPayload(form) {
  const payload = {
    name: form.companyName.trim(),
    phone: form.phone.trim() || null,
    website: form.website.trim() || null,
    tax_id: form.taxId.trim() || null,
    address: {
      street: form.streetAddress.trim(),
      city: form.city.trim(),
      state: form.state.trim(),
      postal_code: form.postalCode.trim(),
    },
  };

  const country = String(form.countryCode || "").toUpperCase();
  if (country === "MA" || country === "CD") {
    payload.cnss_affiliation_number =
      String(form.cnssAffiliationNumber || "").replace(/[\s-]+/g, "") || null;
    if (country === "MA") {
      payload.cnss_city_code =
        String(form.cnssCityCode || "").replace(/\D+/g, "") || null;
    }
  }

  return payload;
}

export function useTenantCompanyProfile() {
  const loading = ref(false);
  const saving = ref(false);
  const error = ref("");
  const successMessage = ref("");
  const profile = ref(null);

  function applyProfile(apiProfile) {
    profile.value = mapProfileToForm(apiProfile);
  }

  async function load() {
    loading.value = true;
    error.value = "";
    successMessage.value = "";

    try {
      const data = await tenantProfileApiService.fetchProfile();
      applyProfile(data);
    } catch (e) {
      error.value =
        e.response?.data?.message ||
        t("tenant.profile.loadError");
      profile.value = null;
    } finally {
      loading.value = false;
    }
  }

  async function save(form) {
    saving.value = true;
    error.value = "";
    successMessage.value = "";

    try {
      const data = await tenantProfileApiService.updateProfile(mapFormToPayload(form));
      applyProfile(data);
      successMessage.value = t("tenant.profile.saved");
    } catch (e) {
      error.value =
        e.response?.data?.message ||
        t("tenant.profile.saveError");
      throw e;
    } finally {
      saving.value = false;
    }
  }

  return {
    profile,
    loading,
    saving,
    error,
    successMessage,
    load,
    save,
    emptyProfileForm,
  };
}
