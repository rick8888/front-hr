import { describe, expect, it } from "vitest";
import { setLocale, translate } from "../../src/i18n/index.js";

// Chaque module de traduction doit exposer exactement les mêmes clés en fr et en en.
const modules = import.meta.glob("../../src/i18n/locales/**/{fr,en}.js", { eager: true, import: "default" });

const pairs = {};
for (const [path, messages] of Object.entries(modules)) {
  const dir = path.replace(/\/(fr|en)\.js$/, "");
  const lang = path.endsWith("/fr.js") ? "fr" : "en";
  pairs[dir] = { ...(pairs[dir] || {}), [lang]: messages };
}

describe("traductions", () => {
  it.each(Object.keys(pairs))("%s : mêmes clés en français et en anglais", (dir) => {
    const { fr = {}, en = {} } = pairs[dir];
    expect(Object.keys(fr).filter((k) => !(k in en)), "clés absentes en anglais").toEqual([]);
    expect(Object.keys(en).filter((k) => !(k in fr)), "clés absentes en français").toEqual([]);
  });

  it("aucune traduction vide", () => {
    const empty = Object.entries(modules).flatMap(([path, messages]) =>
      Object.entries(messages)
        .filter(([, v]) => typeof v !== "string" || v.trim() === "")
        .map(([k]) => `${path} → ${k}`),
    );
    expect(empty).toEqual([]);
  });

  it("remplace les paramètres et retombe sur la clé inconnue", () => {
    setLocale("fr");
    expect(translate("statutory.closure.confirmClose", { period: "2026-11" })).toContain("2026-11");
    expect(translate("cle.inexistante")).toBe("cle.inexistante");
    setLocale("en");
    expect(translate("statutory.accounting.title")).toBe("Payroll accounting export");
    setLocale("fr");
  });
});
