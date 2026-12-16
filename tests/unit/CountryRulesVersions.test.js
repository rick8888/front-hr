import { flushPromises, mount } from "@vue/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";
import LegalTaxVersionsModal from "../../src/pages/sup-admin/cotisations/components/LegalTaxVersionsModal.vue";
import { legalTaxApiService } from "../../src/pages/sup-admin/cotisations/services/legal-tax.api.service.js";
import CountryRulesPage from "../../src/pages/sup-admin/regles-pays/CountryRulesPage.vue";
import { countryRulesApi } from "../../src/pages/sup-admin/regles-pays/services/country-rules.api.service.js";
import { countriesApiService } from "../../src/pages/organization/services/countries.api.service.js";

const ModalStub = { props: ["modelValue"], template: "<div v-if='modelValue'><slot /></div>" };
const stubs = { Modal: ModalStub, PageHero: true };

const cnss = {
  initial: { employer_rate: 0.13, employee_rate: 0.05, ceiling: null, floor: null, formula: null, employer_formula: null, applies_if: null, brackets: [], is_current: false },
  versions: [
    { id: 4, effective_from: "2026-11-01", employer_rate: 0.14, employee_rate: 0.05, ceiling: null, floor: null, brackets: [], is_current: true, is_future: false, locked: true, legal_reference: "Arrêté 2026" },
  ],
};

beforeEach(() => vi.restoreAllMocks());

describe("versions d'une cotisation", () => {
  it("pré-remplit avec la version en vigueur, saisit les taux en % et signale les bulletins validés", async () => {
    vi.spyOn(legalTaxApiService, "fetchVersions").mockResolvedValue(cnss);
    const create = vi.spyOn(legalTaxApiService, "createVersion").mockResolvedValue({ data: cnss, locked_payrolls: 3 });
    const wrapper = mount(LegalTaxVersionsModal, { props: { open: true, tax: { id: 1, code: "CNSS_RDC", type: "percent" } }, global: { stubs } });
    await flushPromises();

    expect(wrapper.text()).toContain("En vigueur");
    expect(wrapper.text()).toContain("Arrêté 2026");
    const remove = wrapper.findAll("button").find((b) => b.text() === "Supprimer");
    expect(remove.attributes("disabled")).toBeDefined();

    const numbers = wrapper.findAll("input[type=number]");
    expect(numbers[0].element.value).toBe("14");
    await numbers[1].setValue(6);
    await wrapper.find("input[type=month]").setValue("2027-01");
    await wrapper.find("form").trigger("submit");
    await flushPromises();

    expect(create.mock.calls[0][1]).toMatchObject({ effective_from: "2027-01-01", employer_rate: 0.14, employee_rate: 0.06, ceiling: null });
    expect(wrapper.text()).toContain("3 bulletin(s) déjà validé(s)");
    expect(wrapper.emitted("changed")).toHaveLength(1);
  });
});

describe("règles pays", () => {
  it("reprend les règles livrées et envoie la nouvelle version de rupture", async () => {
    vi.spyOn(countriesApiService, "fetchAll").mockResolvedValue([{ code: "CD", name: "RD Congo" }]);
    const rules = {
      description: "RDC",
      working_days_per_month: 26,
      notice_days_formula: "14 + 7 * FLOOR(SENIORITY_YEARS)",
      notice_applies_to: ["dismissal"],
      severance_formula: "0",
      severance_applies_to: ["dismissal"],
      leave_indemnity: true,
    };
    vi.spyOn(countryRulesApi, "history").mockResolvedValue({ kind: "termination", file_default: rules, file_is_current: true, versions: [] });
    const create = vi.spyOn(countryRulesApi, "create").mockResolvedValue({ kind: "termination", file_default: rules, file_is_current: false, versions: [] });
    const wrapper = mount(CountryRulesPage, { global: { stubs } });
    await flushPromises();

    expect(wrapper.text()).toContain("Règles livrées avec l’application");
    await wrapper.find("input.font-mono").setValue("10 + 5 * FLOOR(SENIORITY_YEARS)");
    const resignation = wrapper.findAll("label").find((l) => l.text() === "Démission").find("input");
    await resignation.setValue(true);
    await wrapper.find("form").trigger("submit");
    await flushPromises();

    const [country, kind, body] = create.mock.calls[0];
    expect([country, kind]).toEqual(["CD", "termination"]);
    expect(body.payload.notice_days_formula).toBe("10 + 5 * FLOOR(SENIORITY_YEARS)");
    expect(body.payload.notice_applies_to).toEqual(["dismissal", "resignation"]);
    expect(body.effective_from).toMatch(/^\d{4}-\d{2}-01$/);
    // L'historique affiché n'a pas été modifié par la saisie.
    expect(rules.notice_days_formula).toBe("14 + 7 * FLOOR(SENIORITY_YEARS)");
    expect(wrapper.text()).toContain("Version enregistrée.");
  });
});
