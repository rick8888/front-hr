import { flushPromises, mount } from "@vue/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { setLocale } from "../../src/i18n/index.js";
import apiClient from "../../src/services/api.js";
import { downloadFile } from "../../src/utils/downloadFile.js";
import { parseApiError } from "../../src/utils/apiErrors.js";
import AccountingAccountsPanel from "../../src/pages/payroll/components/AccountingAccountsPanel.vue";
import RetroBulkPanel from "../../src/pages/payroll/components/RetroBulkPanel.vue";
import PayrollSalarySimulator from "../../src/pages/payroll/PayrollSalarySimulator.vue";
import AnnualCertificatesCard from "../../src/components/self-service/AnnualCertificatesCard.vue";
import { accountingSettingsApi, retroAdjustmentApi, simulatorApi } from "../../src/pages/payroll/services/statutory.api.service.js";
import { payslipsApiService } from "../../src/pages/self-service/services/payslips.api.service.js";

const button = (wrapper, text) => wrapper.findAll("button").find((b) => b.text().includes(text));

beforeEach(() => {
  vi.restoreAllMocks();
  setLocale("fr");
});

describe("comptes comptables de la société", () => {
  it("n'envoie que les comptes saisis, vide = compte du plan", async () => {
    vi.spyOn(accountingSettingsApi, "show").mockResolvedValue({
      plan: "SYSCOHADA",
      journal: null,
      default_journal: "SAL",
      accounts: [
        { key: "personnel_payable", label: "Rémunérations dues", default: "4220", number: "42200000" },
        { key: "withholding_tax", label: "IPR", default: "4472", number: null },
      ],
      codes: [{ code: "PRIME_TRANSPORT", account: "6638" }],
      available_codes: [{ code: "PRIME_TRANSPORT", label: "Transport" }, { code: "PRIME_LOGEMENT", label: "Logement" }],
    });
    const update = vi.spyOn(accountingSettingsApi, "update").mockResolvedValue({});
    const wrapper = mount(AccountingAccountsPanel);
    await flushPromises();

    await wrapper.find("[data-testid=account-personnel_payable]").setValue("");
    await wrapper.find("[data-testid=account-withholding_tax]").setValue(" 44720000 ");
    await wrapper.find("form").trigger("submit");
    await flushPromises();

    expect(update).toHaveBeenCalledWith({
      journal: null,
      accounts: { personnel_payable: null, withholding_tax: "44720000" },
      codes: [{ code: "PRIME_TRANSPORT", account: "6638" }],
    });
    expect(wrapper.emitted("saved")).toHaveLength(1);
  });
});

describe("rappel collectif", () => {
  it("coche les salariés possibles, laisse les bloqués de côté et demande confirmation", async () => {
    vi.spyOn(retroAdjustmentApi, "bulkPreview").mockResolvedValue({
      source_period: "2026-09",
      target_period: "2026-10",
      examined: 3,
      unchanged: 1,
      currency: "CDF",
      totals: { delta_taxable: 100000, delta_non_taxable: 0 },
      rule_note: "",
      employees: [
        { employee_id: 1, name: "Ilunga Patience", matricule: "KA-001", currency: "CDF", delta_taxable: 100000, delta_non_taxable: 0, blocked: null },
        { employee_id: 2, name: "Mbuyi Alice", matricule: "KA-002", currency: "CDF", delta_taxable: 50000, delta_non_taxable: 0, blocked: "Salarié sorti" },
      ],
    });
    const bulkApply = vi.spyOn(retroAdjustmentApi, "bulkApply").mockResolvedValue({ applied: 1, skipped: [] });
    const wrapper = mount(RetroBulkPanel, {
      props: { sourcePeriod: "2026-09", targetPeriod: "2026-10", departments: ["Ventes"] },
      global: { stubs: { ConfirmDialog: { props: ["modelValue"], template: "<button v-if='modelValue' @click=\"$emit('confirm')\">Valider</button>" } } },
    });
    await wrapper.find("form").trigger("submit");
    await flushPromises();
    expect(wrapper.text()).toContain("Salarié sorti");

    await wrapper.findAll("form")[1].trigger("submit");
    expect(bulkApply).not.toHaveBeenCalled();
    await button(wrapper, "Valider").trigger("click");
    await flushPromises();

    expect(bulkApply).toHaveBeenCalledWith({ source_period: "2026-09", target_period: "2026-10", employee_ids: [1], reason: null });
    expect(wrapper.text()).toContain("Rappel appliqué à 1 salarié(s)");
    expect(wrapper.emitted("applied")).toHaveLength(1);
  });
});

describe("simulateur", () => {
  it("le PDF reprend la simulation affichée et les scénarios se comparent", async () => {
    vi.spyOn(simulatorApi, "components").mockResolvedValue([]);
    vi.spyOn(simulatorApi, "simulate").mockImplementation(async (input) => ({
      period: input.period, contract_currency: "USD", fiscal_currency: "CDF", exchange_rate: 2800, base_salary: input.amount * 1.3,
      net_payment: input.amount, gross_contract: input.amount * 1.3, employer_cost: 1, employer_cost_contract: input.amount * 1.5,
      summary: {}, lines: [], notes: [],
    }));
    const downloadPdf = vi.spyOn(simulatorApi, "downloadPdf").mockResolvedValue();
    const wrapper = mount(PayrollSalarySimulator);
    await flushPromises();
    await wrapper.find("form").trigger("submit");
    await flushPromises();

    await button(wrapper, "Garder pour comparer").trigger("click");
    expect(button(wrapper, "Garder pour comparer").attributes("disabled")).toBeDefined();

    // Le formulaire change sans relancer : le PDF garde le montant simulé.
    await wrapper.find("form input[type=number]").setValue(2000);
    await wrapper.findAll("form")[1].trigger("submit");
    await flushPromises();
    expect(downloadPdf.mock.calls[0][0]).toMatchObject({ amount: 1000, show_employer_cost: false, candidate_name: null });

    await wrapper.find("form").trigger("submit");
    await flushPromises();
    await button(wrapper, "Garder pour comparer").trigger("click");
    expect(wrapper.text()).toContain("Simulation 1");
    expect(wrapper.text()).toContain("Simulation 2");
  });
});

describe("attestations annuelles du salarié", () => {
  it("liste les années, signale l'année en cours et télécharge", async () => {
    vi.spyOn(payslipsApiService, "fetchAnnualCertificates").mockResolvedValue([
      { year: 2026, months: 11, provisional: true },
      { year: 2025, months: 12, provisional: false },
    ]);
    const download = vi.spyOn(payslipsApiService, "downloadAnnualCertificate").mockResolvedValue();
    const wrapper = mount(AnnualCertificatesCard);
    await flushPromises();
    expect(wrapper.findAll("li")[0].text()).toContain("provisoire");
    expect(wrapper.findAll("li")[1].text()).not.toContain("provisoire");
    await wrapper.findAll("button")[1].trigger("click");
    expect(download).toHaveBeenCalledWith(2025);
  });
});

describe("téléchargement", () => {
  it("relit le message d'erreur de l'API renvoyé en Blob", async () => {
    const body = new Blob([JSON.stringify({ message: "Rubrique inconnue." })]);
    if (!body.text) body.text = async () => JSON.stringify({ message: "Rubrique inconnue." });
    vi.spyOn(apiClient, "request").mockRejectedValue({ response: { status: 422, data: body } });
    const error = await downloadFile("/x", "x.pdf").catch((e) => e);
    expect(parseApiError(error)).toBe("Rubrique inconnue.");
  });
});
