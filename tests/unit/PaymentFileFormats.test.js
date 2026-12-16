import { flushPromises, mount } from "@vue/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";
import PaymentFileSettingsModal from "../../src/pages/payroll/components/PaymentFileSettingsModal.vue";
import { paymentBatchApi } from "../../src/pages/payroll/services/statutory.api.service.js";

const stubs = { Modal: { props: ["modelValue"], template: "<div v-if='modelValue'><slot /></div>" } };

const settings = {
  formats: [
    { key: "generic_bank", label: "Générique — virement (CSV)", method: "bank", operator: null, built_in: true, source: "Interne" },
    { key: "iso20022_pain001", label: "ISO 20022", method: "bank", operator: null, built_in: true, source: "Norme [À VALIDER avec la banque]" },
    { key: "mpesa_b2c", label: "M-Pesa B2C", method: "mobile_money", operator: "mpesa", built_in: true, source: "Safaricom" },
    { key: "generic_mobile", label: "Générique Mobile Money", method: "mobile_money", operator: null, built_in: true, source: "Interne" },
  ],
  fields: { account: "Compte bancaire", amount: "Montant", matricule: "Matricule" },
  phone_formats: ["international", "plus", "local", "raw"],
  defaults: { bank: "generic_bank", mobile_money: { mpesa: "mpesa_b2c", airtel_money: "generic_mobile", orange_money: "generic_mobile" } },
  debtor: { name: "Goma Services", account: "", bic: "" },
};

beforeEach(() => vi.restoreAllMocks());

describe("formats des fichiers de paiement", () => {
  it("propose les formats compatibles par opérateur et envoie un format personnalisé", async () => {
    vi.spyOn(paymentBatchApi, "fileSettings").mockResolvedValue(settings);
    const save = vi.spyOn(paymentBatchApi, "saveFileSettings").mockResolvedValue(settings);
    const wrapper = mount(PaymentFileSettingsModal, { props: { open: true }, global: { stubs } });
    await flushPromises();

    const selects = wrapper.findAll("select");
    // Virement : formats bancaires seulement ; M-Pesa : son format et le générique.
    expect(selects[0].findAll("option").map((o) => o.element.value)).toEqual(["generic_bank", "iso20022_pain001"]);
    // Ordre des opérateurs : Orange Money, Airtel Money, M-Pesa.
    expect(selects[1].findAll("option").map((o) => o.element.value)).toEqual(["generic_mobile"]);
    expect(selects[3].findAll("option").map((o) => o.element.value)).toEqual(["mpesa_b2c", "generic_mobile"]);
    expect(wrapper.text()).toContain("[À VALIDER avec la banque]");

    await selects[0].setValue("iso20022_pain001");
    await wrapper.findAll("input[type=text]")[1].setValue("00011 0000123");
    await wrapper.findAll("button").find((b) => b.text() === "+ Nouveau format").trigger("click");
    const formatName = wrapper.findAll("input[type=text]").find((i) => i.attributes("maxlength") === "80");
    await formatName.setValue("TMB salaires");
    await wrapper.findAll("button").find((b) => b.text() === "Enregistrer").trigger("click");
    await flushPromises();

    const payload = save.mock.calls[0][0];
    expect(payload.defaults.bank).toBe("iso20022_pain001");
    expect(payload.debtor.account).toBe("00011 0000123");
    expect(payload.custom[0]).toMatchObject({ label: "TMB salaires", method: "bank", delimiter: ";" });
    expect(payload.custom[0].columns.map((c) => c.field)).toEqual(["account", "beneficiary_name", "amount", "currency"]);
    expect(wrapper.text()).toContain("Réglages enregistrés.");
  });

  it("télécharge le lot au format choisi", async () => {
    const { default: Page } = await import("../../src/pages/payroll/PayrollPaymentBatches.vue");
    vi.spyOn(paymentBatchApi, "list").mockResolvedValue([{ id: 7, period: "2026-11", method: "bank", operator: null, items_count: 2, total_amount: 2000, currency: "USD", status: "draft" }]);
    vi.spyOn(paymentBatchApi, "fileSettings").mockResolvedValue(settings);
    const download = vi.spyOn(paymentBatchApi, "download").mockResolvedValue();
    const wrapper = mount(Page, { global: { stubs: { ...stubs, ConfirmDialog: true, PaymentFileSettingsModal: true } } });
    await flushPromises();

    const select = wrapper.find("select[aria-label='Format du fichier']");
    await select.setValue("iso20022_pain001");
    await wrapper.findAll("button").find((b) => b.text() === "Télécharger le fichier").trigger("click");
    await flushPromises();
    expect(download).toHaveBeenCalledWith(expect.objectContaining({ id: 7 }), "iso20022_pain001");
  });
});
