import apiClient from "../../../services/api.js";

function unwrap(data) {
  return data?.data ?? data;
}

/** URL de chaque type de pointage (aussi utilisée par la file hors-ligne). */
export const CLOCK_URLS = {
  check_in: "/attendance/check-in",
  check_out: "/attendance/check-out",
  break_start: "/attendance/break/start",
  break_end: "/attendance/break/end",
};

/** Self-service : GET /attendance + pointages. */
export const attendanceApiService = {
  async fetchMine() {
    const { data } = await apiClient.get("/attendance");
    return unwrap(data) ?? {};
  },

  /**
   * Pointage avec son contexte (identifiant d'événement, heure du téléphone,
   * position GPS). L'identifiant sert aussi de clé anti-doublon.
   */
  async clock(type, body = {}) {
    const headers = body.client_event_id ? { "Idempotency-Key": body.client_event_id } : {};
    const { data } = await apiClient.post(CLOCK_URLS[type], body, { headers });
    return unwrap(data) ?? {};
  },

  checkIn(body) {
    return this.clock("check_in", body);
  },

  checkOut(body) {
    return this.clock("check_out", body);
  },

  startBreak(body) {
    return this.clock("break_start", body);
  },

  endBreak(body) {
    return this.clock("break_end", body);
  },
};
