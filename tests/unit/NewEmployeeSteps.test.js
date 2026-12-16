import { mount } from "@vue/test-utils";
import { ref } from "vue";
import { beforeEach, describe, expect, it, vi } from "vitest";
import NewEmployeeStepPersonal from "../../src/pages/employees/new/NewEmployeeStepPersonal.vue";
import NewEmployeeStepEmployment from "../../src/pages/employees/new/NewEmployeeStepEmployment.vue";
import { NEW_EMPLOYEE_FORM } from "../../src/pages/employees/new/formParts.js";
import { setLocale } from "../../src/i18n/index.js";

function context(overrides = {}) {
  return {
    form: ref({ employeeCode: "", email: "", phone: "", firstName: "", dateOfJoining: "", paymentMethod: "bank_transfer", probationMonths: 0 }),
    errors: ref({}),
    profilePhotoPreview: ref(""),
    bloodGroups: ["A+", "O-"],
    relationships: ["Conjoint"],
    handlePhotoUpload: vi.fn(),
    clearPhoto: vi.fn(),
    MARITAL_STATUSES: [],
    PAYMENT_METHODS: [],
    MOBILE_MONEY_OPERATORS: [],
    resourcesLoading: ref(false),
    resourcesError: ref(""),
    teams: ref([]),
    designations: ref([]),
    shifts: ref([]),
    managers: ref([]),
    departments: ref([]),
    attendanceTypes: ref([]),
    roleOptions: ref([]),
    loadResources: vi.fn(),
    mobileMoneyPlaceholder: ref(""),
    probationEndDate: ref(""),
    ...overrides,
  };
}

describe("étapes du formulaire de création d'employé", () => {
  beforeEach(() => setLocale("fr"));

  it("l'étape 1 écrit dans le formulaire de la page et affiche ses erreurs", async () => {
    const ctx = context({ errors: ref({ employeeCode: "Matricule requis" }) });
    const wrapper = mount(NewEmployeeStepPersonal, { global: { provide: { [NEW_EMPLOYEE_FORM]: ctx } } });

    await wrapper.find("input:not([type=file])").setValue("EMP-001");
    expect(ctx.form.value.employeeCode).toBe("EMP-001");
    expect(wrapper.text()).toContain("Matricule requis");
  });

  it("l'étape 2 s'affiche avec les référentiels fournis", () => {
    const ctx = context({ teams: ref([{ id: 1, name: "Équipe Kinshasa" }]) });
    const wrapper = mount(NewEmployeeStepEmployment, { global: { provide: { [NEW_EMPLOYEE_FORM]: ctx } } });
    expect(wrapper.find("input, select").exists()).toBe(true);
  });

  it("l'étape 2 enregistre le code pointeuse", async () => {
    const ctx = context();
    const wrapper = mount(NewEmployeeStepEmployment, { global: { provide: { [NEW_EMPLOYEE_FORM]: ctx } } });
    await wrapper.find("[data-testid=device-pin]").setValue("42");
    expect(ctx.form.value.devicePin).toBe("42");
  });
});
