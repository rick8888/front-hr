import { flushPromises, mount } from "@vue/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { setLocale } from "../../src/i18n/index.js";

vi.mock("../../src/pages/payroll/services/statutory.api.service.js", () => ({
  accountingExportApi: { preview: vi.fn(), downloadCsv: vi.fn() },
}));

const { accountingExportApi } = await import("../../src/pages/payroll/services/statutory.api.service.js");
const { default: PayrollAccountingExport } = await import("../../src/pages/payroll/PayrollAccountingExport.vue");

const balancedExport = {
  period: "2026-11",
  plan: "SYSCOHADA",
  journal: "SAL",
  piece: "SAL-202611",
  entry_date: "2026-11-30",
  currency: "CDF",
  payrolls_included: 1,
  warnings: [],
  plan_note: "",
  totals: { debit: 1150000, credit: 1150000, balanced: true },
  entries: [
    { account: "6611", auxiliary: null, label: "Salaires", debit: 1150000, credit: 0 },
    { account: "4220", auxiliary: "LM-001", label: "Nets", debit: 0, credit: 1000000 },
    { account: "4472", auxiliary: null, label: "IPR", debit: 0, credit: 150000 },
  ],
};

describe("PayrollAccountingExport", () => {
  beforeEach(() => setLocale("fr"));

  it("affiche l'écriture équilibrée et n'autorise le CSV qu'après l'aperçu de la période", async () => {
    accountingExportApi.preview.mockResolvedValue(balancedExport);
    const wrapper = mount(PayrollAccountingExport);
    await wrapper.find("input[type=month]").setValue("2026-11");

    const download = () => wrapper.findAll("button").find((b) => b.text() === "Télécharger le CSV");
    expect(download().attributes("disabled")).toBeDefined();

    await wrapper.find("form").trigger("submit");
    await flushPromises();

    expect(accountingExportApi.preview).toHaveBeenCalledWith("2026-11");
    expect(wrapper.text()).toContain("Écriture équilibrée");
    expect(wrapper.findAll("tbody tr")).toHaveLength(3);
    expect(wrapper.text()).toContain("LM-001");
    expect(download().attributes("disabled")).toBeUndefined();

    await download().trigger("click");
    expect(accountingExportApi.downloadCsv).toHaveBeenCalledWith("2026-11");

    // Changer de période invalide le téléchargement tant qu'aucun nouvel aperçu n'est fait.
    await wrapper.find("input[type=month]").setValue("2026-10");
    expect(download().attributes("disabled")).toBeDefined();
  });

  it("affiche le message d'erreur métier de l'API", async () => {
    accountingExportApi.preview.mockRejectedValue({ response: { data: { message: "Aucun plan comptable paramétré pour le pays « MA »." } } });
    const wrapper = mount(PayrollAccountingExport);
    await wrapper.find("form").trigger("submit");
    await flushPromises();

    expect(wrapper.text()).toContain("Aucun plan comptable paramétré pour le pays « MA ».");
    expect(wrapper.find("table").exists()).toBe(false);
  });
});
