import { describe, expect, it } from "vitest";
import { parseApiError } from "../../src/utils/apiErrors.js";
import { useValidation } from "../../src/utils/validation.js";
import { unwrapList, unwrapResource } from "../../src/pages/payroll/utils/payroll-http.js";

describe("parseApiError", () => {
  it("assemble les erreurs de validation Laravel", () => {
    const error = { response: { data: { message: "Invalide", errors: { period: ["Période requise."], reason: ["Motif requis."] } } } };
    expect(parseApiError(error)).toBe("Période requise. Motif requis.");
  });

  it("reprend le message métier (422) puis l'erreur réseau", () => {
    expect(parseApiError({ response: { data: { message: "La période 2026-09 est clôturée." } } })).toBe("La période 2026-09 est clôturée.");
    expect(parseApiError(new Error("Network Error"))).toBe("Pas de connexion au serveur. Vérifiez votre réseau puis réessayez.");
    expect(parseApiError(new Error("timeout of 1000ms exceeded"))).toBe("timeout of 1000ms exceeded");
    expect(parseApiError(undefined)).toBe("Une erreur est survenue.");
  });
});

describe("unwrapResource / unwrapList", () => {
  it("déballe les ressources et collections Laravel", () => {
    expect(unwrapResource({ data: { id: 1 } })).toEqual({ id: 1 });
    expect(unwrapResource({ data: [1, 2] })).toEqual([1, 2]);
    expect(unwrapResource({ id: 3 })).toEqual({ id: 3 });
    expect(unwrapResource(null)).toBeNull();
    expect(unwrapList({ data: [{ id: 1 }] })).toEqual([{ id: 1 }]);
    expect(unwrapList({ data: { id: 1 } })).toEqual([]);
    expect(unwrapList(undefined)).toEqual([]);
  });
});

describe("useValidation", () => {
  const v = useValidation();

  it("valide les e-mails et numéros de téléphone", () => {
    expect(v.validateEmail("rh@congo-bs.demo")).toBe(true);
    expect(v.validateEmail("rh@congo")).toBe(false);
    expect(v.validatePhoneNumber("+243812345678")).toBe(true);
    expect(v.validatePhoneNumber("081-234-5678")).toBe(true);
    expect(v.validatePhoneNumber("12")).toBe(false);
  });

  it("valide les champs requis et longueurs", () => {
    expect(v.validateRequired("")).toBe(false);
    expect(v.validateRequired(0)).toBe(true);
    expect(v.validatePassword("1234567")).toBe(false);
    expect(v.validateMinLength("abc", 3)).toBe(true);
    expect(v.validateMaxLength("abcd", 3)).toBe(false);
  });
});
