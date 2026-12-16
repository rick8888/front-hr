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

describe("modification d'une cotisation", () => {
  it("demande un motif quand la correction touche des bulletins validés, puis le renvoie", async () => {
    const { default: LegalTaxFormModal } = await import("../../src/pages/sup-admin/cotisations/components/LegalTaxFormModal.vue");
    const refusal = { response: { status: 422, data: { errors: { correction_reason: ["Ces paramètres ont servi à 2 bulletin(s)…"] } } } };
    const saveHandler = vi.fn().mockRejectedValueOnce(refusal).mockResolvedValueOnce({});
    const tax = { id: 1, country_id: 1, code: "CNSS_RDC", name: "CNSS", type: "percent", base_target: "GROSS", employer_rate: 0.13, employee_rate: 0.05, versions_count: 1 };
    const wrapper = mount(LegalTaxFormModal, {
      props: { open: false, tax, countries: [{ id: 1, code: "CD", currency: "CDF" }], saveHandler },
      global: { stubs: { Modal: { props: ["modelValue"], template: "<div v-if='modelValue'><slot /><slot name='footer' /></div>" }, TaxBracketsEditor: true } },
    });
    await wrapper.setProps({ open: true });

    expect(wrapper.text()).toContain("utilisez plutôt le bouton « Versions »");
    const save = () => wrapper.findAll("button").find((b) => b.text() === "Enregistrer").trigger("click");
    await save();
    await flushPromises();
    expect(wrapper.text()).toContain("Ces paramètres ont servi à 2 bulletin(s)");
    expect(wrapper.emitted("update:open")).toBeUndefined();

    await wrapper.find("textarea[maxlength='500']").setValue("Erreur de saisie du taux");
    await save();
    await flushPromises();
    expect(saveHandler.mock.calls[1][0].correction_reason).toBe("Erreur de saisie du taux");
    expect(saveHandler.mock.calls[0][0].correction_reason).toBeUndefined();
    expect(wrapper.emitted("update:open")).toEqual([[false]]);
  });
});

describe("congés légaux", () => {
  it("affiche le droit légal par salarié puis applique et recharge les soldes", async () => {
    const { default: LegalLeaveModal } = await import("../../src/pages/leave-management/components/LegalLeaveModal.vue");
    const { leaveBalancesApiService } = await import("../../src/pages/leave/services/leaveBalances.api.service.js");
    const preview = {
      year: 2026,
      description: "RDC [À VALIDER]",
      missing_types: [{ code: "CONGE_ANNUEL", name: "Congé annuel" }],
      to_raise: 1,
      rows: [
        { employee_id: 1, name: "Agent KS-1", matricule: "KS-1", months: 12, rate: 1, seniority_days: 2, days: 14, current: null, status: "raise", minor: false },
        { employee_id: 2, name: "Agent KS-3", matricule: "KS-3", months: 12, rate: 1.5, seniority_days: 0, days: 18, current: 20, status: "above", minor: true },
      ],
    };
    vi.spyOn(leaveBalancesApiService, "legalPreview").mockResolvedValue(preview);
    const apply = vi.spyOn(leaveBalancesApiService, "legalApply").mockResolvedValue({ raised: 1, created_types: ["CONGE_ANNUEL"], preview: { ...preview, to_raise: 0, missing_types: [] } });
    const wrapper = mount(LegalLeaveModal, { props: { open: true }, global: { stubs } });
    await flushPromises();

    expect(wrapper.text()).toContain("Congé annuel");
    expect(wrapper.text()).toContain("À relever");
    expect(wrapper.text()).toContain("Plus favorable");
    expect(wrapper.text()).toContain("moins de 18 ans");
    const button = wrapper.findAll("button").find((b) => b.text().startsWith("Appliquer"));
    await button.trigger("click");
    await flushPromises();

    expect(apply).toHaveBeenCalledWith(new Date().getFullYear());
    expect(wrapper.text()).toContain("1 solde(s) relevé(s), 1 type(s) de congé créé(s).");
    expect(wrapper.emitted("applied")).toHaveLength(1);
  });
});

describe("acquisition mensuelle des congés", () => {
  it("bascule en mensuel, affiche l'acquis à ce jour et le nombre de mois crédités", async () => {
    const { default: LegalLeaveModal } = await import("../../src/pages/leave-management/components/LegalLeaveModal.vue");
    const { leaveBalancesApiService } = await import("../../src/pages/leave/services/leaveBalances.api.service.js");
    const row = { employee_id: 1, name: "Agent KS-1", matricule: "KS-1", months: 12, rate: 1, seniority_days: 2, days: 14, current: null, minor: false };
    vi.spyOn(leaveBalancesApiService, "legalPreview").mockResolvedValue({ mode: "annual", missing_types: [], to_raise: 1, rows: [{ ...row, status: "raise", accrued: 0 }] });
    const setMode = vi.spyOn(leaveBalancesApiService, "legalMode").mockResolvedValue({
      credited: 6,
      preview: { mode: "monthly", missing_types: [], to_raise: 0, rows: [{ ...row, current: 7, status: "monthly", accrued: 7 }] },
    });
    const wrapper = mount(LegalLeaveModal, { props: { open: true }, global: { stubs } });
    await flushPromises();
    expect(wrapper.text()).not.toContain("Acquis à ce jour");

    await wrapper.find("input[type=radio][value=monthly]").trigger("change");
    await flushPromises();

    expect(setMode).toHaveBeenCalledWith("monthly", new Date().getFullYear());
    expect(wrapper.text()).toContain("Acquis à ce jour");
    expect(wrapper.text()).toContain("6 mois crédité(s).");
    expect(wrapper.text()).toContain("Mettre à jour maintenant");
    expect(wrapper.find("input[type=radio][value=monthly]").element.checked).toBe(true);
  });
});
