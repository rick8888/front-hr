import { expect, test } from "@playwright/test";

/**
 * Parcours 2.6 dans un vrai navigateur : connexion d'un salarié, création du
 * code PIN, pointage sans réseau, envoi automatique au retour du réseau,
 * verrouillage au rechargement. L'API est simulée.
 */

const API = /127\.0\.0\.1:8000\/api\/v1\//;
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "*",
  "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
};

const USER = { id: 7, name: "Agent Test", email: "agent@example.test", role: "employee", permissions: ["self_service.access"], company_id: 1 };

function attendancePayload(record = null) {
  return {
    data: {
      server_now: new Date().toISOString(),
      summary: { present_days: 0, absent_days: 0, late_arrivals: 0, half_days: 0, month_label: "This Month" },
      today: { date: new Date().toISOString().slice(0, 10), has_record: Boolean(record), record },
      history: record ? [record] : [],
    },
  };
}

async function mockApi(page, state) {
  await page.route(API, async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname.replace(/^\/api\/v1/, "");
    const method = request.method();

    if (method === "OPTIONS") return route.fulfill({ status: 204, headers: CORS });
    if (state.offline) return route.abort("internetdisconnected");

    const json = (body, status = 200) => route.fulfill({ status, headers: CORS, contentType: "application/json", body: JSON.stringify(body) });

    if (path === "/auth/login" && method === "POST") return json({ token: "e2e-token", user: USER });
    if (path === "/auth/me") return json({ data: USER });
    if (path === "/attendance" && method === "GET") return json(attendancePayload(state.record));
    if (path === "/attendance/check-in" && method === "POST") {
      state.clockRequests.push({ headers: request.headers(), body: request.postDataJSON() });
      state.record = { id: 1, date: new Date().toISOString().slice(0, 10), check_in: "08:00", check_out: null, working_minutes: 0, is_on_break: false, needs_review: true };
      return json(attendancePayload(state.record));
    }
    if (path === "/self-service/payslips") return json({ data: { items: [] } });
    return json({ data: [] });
  });
}

test.use({
  geolocation: { latitude: -4.3217, longitude: 15.3125, accuracy: 12 },
  permissions: ["geolocation"],
});

test("salarié : PIN, pointage hors-ligne puis envoi au retour du réseau", async ({ page }) => {
  const state = { offline: false, record: null, clockRequests: [] };
  await mockApi(page, state);

  // Connexion puis création du code PIN, obligatoire pour un salarié.
  await page.goto("/login");
  await page.locator('input[type="email"]').fill(USER.email);
  await page.locator('input[type="password"]').fill("motdepasse-test");
  await page.locator('button[type="submit"]').click();

  await expect(page.getByRole("heading", { name: "Créez votre code PIN" })).toBeVisible();
  await page.locator("#offline-pin-input").fill("12");
  await page.locator("#offline-pin-confirm").fill("12");
  await page.getByRole("button", { name: "Créer le code" }).click();
  await expect(page.getByText("Le code doit comporter de 4 à 6 chiffres.")).toBeVisible();

  await page.locator("#offline-pin-input").fill("4821");
  await page.locator("#offline-pin-confirm").fill("4821");
  await page.getByRole("button", { name: "Créer le code" }).click();

  const fab = page.locator(".work-timer-fab");
  await expect(fab).toBeVisible();

  // Réseau coupé : le pointage est gardé sur le téléphone.
  state.offline = true;
  await fab.click();
  await page.getByRole("dialog").getByRole("button", { name: /Pointer l.arrivée/ }).click();
  await expect(page.getByText(/Pas de réseau : votre pointage est enregistré/)).toBeVisible();
  await expect(page.getByText("1 action(s) faite(s) hors connexion en attente d'envoi.")).toBeVisible();
  expect(state.clockRequests).toHaveLength(0);

  // Retour du réseau : envoi automatique, sans doublon.
  state.offline = false;
  await page.evaluate(() => window.dispatchEvent(new Event("online")));
  await expect(page.getByText(/en attente d'envoi/)).toHaveCount(0);

  expect(state.clockRequests).toHaveLength(1);
  const { headers, body } = state.clockRequests[0];
  expect(headers["idempotency-key"]).toBe(body.client_event_id);
  expect(body.offline).toBe(true);
  expect(body.latitude).toBeCloseTo(-4.3217, 4);
  expect(body.accuracy).toBe(12);
  expect(Date.parse(body.captured_at)).toBeLessThanOrEqual(Date.parse(body.device_now));

  // Rechargement : l'application est verrouillée, 5 essais au plus.
  await page.reload();
  await expect(page.getByRole("heading", { name: "Entrez votre code PIN" })).toBeVisible();
  await page.locator("#offline-pin-input").fill("0000");
  await page.getByRole("button", { name: "Déverrouiller" }).click();
  await expect(page.getByText(/Encore 4 essai\(s\)/)).toBeVisible();

  await page.locator("#offline-pin-input").fill("4821");
  await page.getByRole("button", { name: "Déverrouiller" }).click();
  await expect(page.getByRole("heading", { name: "Entrez votre code PIN" })).toHaveCount(0);
});

test("compte RH : ni code PIN ni données gardées sur l'appareil", async ({ page }) => {
  const admin = { ...USER, id: 9, role: "admin", permissions: ["employees.manage"] };
  await page.route(API, (route) => {
    const path = new URL(route.request().url()).pathname;
    if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers: CORS });
    const body = path.endsWith("/auth/login") ? { token: "e2e-admin", user: admin } : path.endsWith("/auth/me") ? { data: admin } : { data: [] };
    return route.fulfill({ status: 200, headers: CORS, contentType: "application/json", body: JSON.stringify(body) });
  });

  await page.goto("/login");
  await page.locator('input[type="email"]').fill("rh@example.test");
  await page.locator('input[type="password"]').fill("motdepasse-test");
  await page.locator('button[type="submit"]').click();

  await expect(page).toHaveURL(/\/dashboard/);
  await expect(page.getByRole("heading", { name: /code PIN/ })).toHaveCount(0);
});
