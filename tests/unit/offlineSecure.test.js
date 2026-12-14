import { webcrypto } from "node:crypto";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

// Base IndexedDB en mémoire (jsdom n'en fournit pas).
vi.mock("../../src/services/offline/offlineDb.js", () => {
  const stores = { responses: new Map(), queue: new Map() };
  const keyOf = (name, value) => (name === "queue" ? value.id : value.key);
  return {
    STORES: { responses: "responses", queue: "queue" },
    __stores: stores,
    runStore: async (name, _mode, action) => {
      const map = stores[name];
      let result = null;
      action({
        get: (k) => {
          result = map.get(k) ?? null;
          return null;
        },
        getAll: () => {
          result = [...map.values()];
          return null;
        },
        put: (v) => {
          map.set(keyOf(name, v), structuredClone(v));
          return null;
        },
        delete: (k) => {
          map.delete(k);
          return null;
        },
        clear: () => {
          map.clear();
          return null;
        },
      });
      return result;
    },
    allEntries: async (name) => [...stores[name].values()],
    deleteKeys: async (name, keys) => keys.forEach((k) => stores[name].delete(k)),
  };
});

if (!globalThis.crypto?.subtle) {
  Object.defineProperty(globalThis, "crypto", { value: webcrypto, configurable: true });
}

const db = await import("../../src/services/offline/offlineDb.js");
const pin = await import("../../src/services/offline/offlineCrypto.js");
const cache = await import("../../src/services/offline/offlineCache.js");
const queue = await import("../../src/services/offline/offlineQueue.js");
const { offlineState } = await import("../../src/services/offline/offlineState.js");
const { applyPendingClockEvents } = await import("../../src/utils/attendanceOfflineOverlay.js");

const USER = 7;

function loginAs(role, id = USER) {
  localStorage.setItem("user", JSON.stringify({ id, role }));
}

beforeAll(() => {
  pin.__setPinIterationsForTests(1000);
});

beforeEach(() => {
  localStorage.clear();
  db.__stores.responses.clear();
  db.__stores.queue.clear();
  pin.forgetPin(USER);
  loginAs("employe");
});

describe("code PIN", () => {
  it("chiffre avec la clé du PIN et refuse de lire une fois verrouillé", async () => {
    await pin.createPin(USER, "4821");
    expect(pin.isUnlockedFor(USER)).toBe(true);

    const sealed = await pin.sealJson({ net: 1980662.83 });
    expect(await pin.openJson(sealed)).toEqual({ net: 1980662.83 });

    pin.lockPin();
    expect(pin.pinState.status).toBe("locked");
    expect(await pin.openJson(sealed)).toBeNull();

    expect((await pin.unlockWithPin(USER, "4821")).ok).toBe(true);
    expect(await pin.openJson(sealed)).toEqual({ net: 1980662.83 });
  });

  it("compte les erreurs et signale l'épuisement au 5e essai", async () => {
    await pin.createPin(USER, "123456");
    pin.lockPin();

    for (let i = 1; i < pin.PIN_MAX_ATTEMPTS; i += 1) {
      const result = await pin.unlockWithPin(USER, "000000");
      expect(result).toEqual({ ok: false, remaining: pin.PIN_MAX_ATTEMPTS - i, exhausted: false });
    }
    expect((await pin.unlockWithPin(USER, "000000")).exhausted).toBe(true);
  });

  it("n'accepte que 4 à 6 chiffres", () => {
    expect(pin.isValidPinFormat("123")).toBe(false);
    expect(pin.isValidPinFormat("12a4")).toBe(false);
    expect(pin.isValidPinFormat("1234")).toBe(true);
    expect(pin.isValidPinFormat("1234567")).toBe(false);
  });
});

describe("cache chiffré", () => {
  it("n'écrit rien sans PIN, et rien en clair avec", async () => {
    await cache.writeCached(`${USER}|/self-service/payslips`, { items: ["SALAIRE-SECRET"] });
    expect(db.__stores.responses.size).toBe(0);

    await pin.createPin(USER, "4821");
    await cache.writeCached(`${USER}|/self-service/payslips`, { items: ["SALAIRE-SECRET"] }, { "content-type": "application/json" });

    const stored = [...db.__stores.responses.values()][0];
    expect(JSON.stringify(stored)).not.toContain("SALAIRE-SECRET");
    expect(Buffer.from(stored.body.ct).toString("utf8")).not.toContain("SALAIRE-SECRET");

    const read = await cache.readCached(`${USER}|/self-service/payslips`);
    expect(read.data).toEqual({ items: ["SALAIRE-SECRET"] });
    expect(read.headers).toEqual({ "content-type": "application/json" });

    pin.lockPin();
    expect(await cache.readCached(`${USER}|/self-service/payslips`)).toBeNull();
  });

  it("ne garde que les 3 derniers PDF de bulletins", async () => {
    await pin.createPin(USER, "4821");
    for (const id of [1, 2, 3, 4]) {
      await cache.writeCached(`${USER}|/self-service/payslips/${id}/pdf`, new Blob([`%PDF-${id}`], { type: "application/pdf" }));
      await new Promise((r) => setTimeout(r, 5));
    }
    const pdfKeys = [...db.__stores.responses.keys()].filter((k) => k.endsWith("/pdf")).sort();
    expect(pdfKeys).toEqual([2, 3, 4].map((id) => `${USER}|/self-service/payslips/${id}/pdf`));

    const read = await cache.readCached(`${USER}|/self-service/payslips/4/pdf`);
    expect(read.data).toBeInstanceOf(Blob);
    expect(read.data.type).toBe("application/pdf");
  });

  it("concerne aussi les managers d'équipe, jamais les comptes RH / admin", () => {
    loginAs("team_manager");
    expect(cache.cacheKeyFor({ method: "get", url: "/attendance" })).toBe(`${USER}|/attendance`);
    loginAs("admin");
    expect(cache.cacheKeyFor({ method: "get", url: "/attendance" })).toBeNull();
  });
});

describe("file des actions hors-ligne", () => {
  const networkError = () => Object.assign(new Error("Network Error"), { code: "ERR_NETWORK" });
  const httpError = (status, message) => Object.assign(new Error("HTTP"), { response: { status, data: { message } } });

  it("refuse de mettre en file sans PIN saisi", async () => {
    expect(await queue.enqueueAction(USER, { kind: "attendance", url: "/attendance/check-in", body: {} })).toBeNull();
  });

  it("envoie dans l'ordre, garde les refus et s'arrête sans réseau", async () => {
    await pin.createPin(USER, "4821");
    await queue.enqueueAction(USER, { id: "evt-a", kind: "attendance", url: "/attendance/check-in", body: { type: "check_in", latitude: -4.32 } });
    await new Promise((r) => setTimeout(r, 2));
    await queue.enqueueAction(USER, { id: "evt-b", kind: "leave", url: "/leave-requests", body: { reason: "Mariage" } });
    await new Promise((r) => setTimeout(r, 2));
    await queue.enqueueAction(USER, { id: "evt-c", kind: "attendance", url: "/attendance/check-out", body: { type: "check_out" } });
    expect(offlineState.queuePending).toBe(3);
    expect(JSON.stringify([...db.__stores.queue.values()])).not.toContain("Mariage");

    const sent = [];
    const send = vi.fn(async (entry) => {
      sent.push(entry.id);
      if (entry.id === "evt-b") throw httpError(422, "Solde insuffisant.");
      if (entry.id === "evt-c") throw networkError();
    });

    const result = await queue.flushQueue(USER, send);
    expect(sent).toEqual(["evt-a", "evt-b", "evt-c"]);
    expect(result).toEqual({ sent: 1, failed: 1, remaining: 1 });
    expect(offlineState.queuePending).toBe(1);
    expect(offlineState.queueFailed).toBe(1);

    const actions = await queue.listActions(USER);
    expect(actions.map((a) => [a.id, a.status])).toEqual([["evt-b", "failed"], ["evt-c", "pending"]]);
    expect(actions[0].error).toBe("Solde insuffisant.");

    await queue.discardAction(USER, "evt-b");
    expect(offlineState.queueFailed).toBe(0);
  });
});

describe("état de pointage avec les pointages en attente", () => {
  const base = { todayIso: "2030-03-12", phase: "out", checkIn: null, checkOut: null, checkInRaw: null, breakMinutes: 0, breakStartedAt: null, isOnBreak: false };

  it("affiche l'arrivée, la pause puis le départ faits hors connexion", () => {
    const state = applyPendingClockEvents(base, [
      { type: "check_in", capturedAt: "2030-03-12T07:30:00Z" },
      { type: "break_start", capturedAt: "2030-03-12T11:00:00Z" },
      { type: "break_end", capturedAt: "2030-03-12T11:45:00Z" },
    ]);
    expect(state.phase).toBe("in");
    expect(state.checkInRaw).toBe("2030-03-12T07:30:00.000Z");
    expect(state.breakMinutes).toBe(45);
    expect(state.pendingSync).toBe(true);

    const done = applyPendingClockEvents(state, [{ type: "check_out", capturedAt: "2030-03-12T16:00:00Z" }]);
    expect(done.phase).toBe("done");
  });

  it("ignore un pointage incohérent avec l'état (double arrivée)", () => {
    const inState = { ...base, phase: "in", checkIn: "08:00" };
    const state = applyPendingClockEvents(inState, [{ type: "check_in", capturedAt: "2030-03-12T09:00:00Z" }]);
    expect(state.checkIn).toBe("08:00");
    expect(state.pendingSync).toBe(false);
  });
});
