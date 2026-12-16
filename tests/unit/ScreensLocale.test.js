import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import Forbidden from "../../src/pages/Forbidden.vue";
import SimpleListingCard from "../../src/components/common/SimpleListingCard.vue";
import { setLocale, setupI18n } from "../../src/i18n/index.js";
import { apiClient } from "../../src/services/api.js";

const i18nPlugin = { install: (app) => setupI18n(app) };
const mountWithI18n = (component, props = {}) =>
  mount(component, { props, global: { plugins: [i18nPlugin], stubs: { RouterLink: { template: "<a><slot /></a>" } } } });

afterEach(() => setLocale("fr", { persist: false }));

describe("écrans en anglais (3.4)", () => {
  it("affiche la page 403 dans la langue choisie", async () => {
    setLocale("fr", { persist: false });
    const wrapper = mountWithI18n(Forbidden);
    expect(wrapper.text()).toContain("Accès interdit");

    setLocale("en", { persist: false });
    await wrapper.vm.$nextTick();
    expect(wrapper.text()).toContain("Access denied");
    expect(wrapper.text()).toContain("Back to the dashboard");
  });

  it("traduit la pagination commune en français (texte source anglais)", () => {
    setLocale("fr", { persist: false });
    const wrapper = mountWithI18n(SimpleListingCard, { title: "Liste", total: 30, rangeFrom: 1, rangeTo: 10, pageCount: 3, currentPage: 1 });
    expect(wrapper.text()).toContain("Précédent");
    expect(wrapper.text()).not.toContain("Previous");
  });

  it("envoie la langue de l'interface à l'API (PDF traduits côté serveur)", async () => {
    const run = (config) => apiClient.interceptors.request.handlers[0].fulfilled({ headers: {}, ...config });
    setLocale("en", { persist: false });
    expect((await run({})).headers["X-Locale"]).toBe("en");
    setLocale("fr", { persist: false });
    expect((await run({})).headers["X-Locale"]).toBe("fr");
  });
});
