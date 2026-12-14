/**
 * Position GPS au moment du pointage (2.6, étape D). Ne bloque jamais le
 * pointage : en cas de refus ou d'échec, on transmet la raison (gps_error)
 * et le serveur marque le pointage « à vérifier ».
 *
 * @returns {Promise<{ latitude: number, longitude: number, accuracy: number } | { gps_error: string }>}
 */
export function capturePosition({ timeout = 10000, maximumAge = 30000 } = {}) {
  const geo = typeof navigator !== "undefined" ? navigator.geolocation : null;
  if (!geo || typeof geo.getCurrentPosition !== "function") {
    return Promise.resolve({ gps_error: "unsupported" });
  }

  return new Promise((resolve) => {
    let settled = false;
    const done = (value) => {
      if (!settled) {
        settled = true;
        resolve(value);
      }
    };
    // Filet de sécurité : certains navigateurs n'appellent jamais le rappel.
    const guard = setTimeout(() => done({ gps_error: "timeout" }), timeout + 2000);

    geo.getCurrentPosition(
      (pos) => {
        clearTimeout(guard);
        done({
          latitude: Number(pos.coords.latitude.toFixed(7)),
          longitude: Number(pos.coords.longitude.toFixed(7)),
          accuracy: Math.round(Number(pos.coords.accuracy) || 0),
        });
      },
      (err) => {
        clearTimeout(guard);
        const reasons = { 1: "denied", 2: "unavailable", 3: "timeout" };
        done({ gps_error: reasons[err?.code] || "unavailable" });
      },
      { enableHighAccuracy: true, timeout, maximumAge },
    );
  });
}
