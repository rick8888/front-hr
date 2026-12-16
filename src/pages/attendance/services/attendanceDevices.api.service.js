import apiClient from "../../../services/api.js";

function unwrap(data) {
  return data?.data ?? data;
}

/** 2.5 — Pointeuses ZKTeco : appareils, journal des pointages, import, badges. */
export const attendanceDevicesApiService = {
  async fetchAll() {
    const { data } = await apiClient.get("/attendance-devices");
    const list = unwrap(data);
    return Array.isArray(list) ? list : [];
  },

  async create(payload) {
    const { data } = await apiClient.post("/attendance-devices", payload);
    return unwrap(data);
  },

  async update(id, payload) {
    const { data } = await apiClient.put(`/attendance-devices/${id}`, payload);
    return unwrap(data);
  },

  async remove(id) {
    await apiClient.delete(`/attendance-devices/${id}`);
  },

  /** @returns {Promise<{ rows: any[], meta: any }>} */
  async fetchPunches(params = {}) {
    const query = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== "" && v !== null && v !== undefined),
    );
    const { data } = await apiClient.get("/attendance-devices/punches", { params: query });
    return { rows: Array.isArray(data?.data) ? data.data : [], meta: data?.meta ?? {} };
  },

  async importFile({ file, deviceId, timezone }) {
    const form = new FormData();
    form.append("file", file);
    if (deviceId) form.append("device_id", String(deviceId));
    if (timezone) form.append("timezone", timezone);
    const { data } = await apiClient.post("/attendance-devices/import", form, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return unwrap(data);
  },

  async reprocess() {
    const { data } = await apiClient.post("/attendance-devices/reprocess");
    return unwrap(data);
  },

  async mapPin(devicePin, employeeId) {
    const { data } = await apiClient.post("/attendance-devices/map-pin", {
      device_pin: devicePin,
      employee_id: employeeId,
    });
    return unwrap(data);
  },
};

/** Adresse et port à saisir dans la pointeuse (menu Communication → ADMS). */
export function admsServerAddress() {
  try {
    const url = new URL(apiClient.defaults.baseURL, window.location.origin);
    const port = url.port || (url.protocol === "https:" ? "443" : "80");
    return { host: url.hostname, port, https: url.protocol === "https:" };
  } catch {
    return { host: window.location.hostname, port: window.location.port || "80", https: false };
  }
}

/** Fuseaux proposés pour les pointeuses (Afrique centrale et de l'Ouest d'abord). */
export const DEVICE_TIMEZONES = [
  "Africa/Kinshasa",
  "Africa/Lubumbashi",
  "Africa/Brazzaville",
  "Africa/Douala",
  "Africa/Libreville",
  "Africa/Luanda",
  "Africa/Abidjan",
  "Africa/Dakar",
  "Africa/Lagos",
  "Africa/Maputo",
  "Africa/Johannesburg",
  "Africa/Casablanca",
  "Europe/Paris",
  "UTC",
];

/** Message d'erreur lisible d'une réponse Laravel. */
export function apiErrorMessage(err, fallback) {
  const data = err?.response?.data;
  const first = data?.errors ? Object.values(data.errors).flat()[0] : null;
  return first || data?.message || fallback;
}
