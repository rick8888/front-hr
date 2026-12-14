/**
 * Extrait un message lisible depuis une erreur Axios / Laravel.
 */
export function parseApiError(error) {
  const data = error?.response?.data;
  if (data?.errors && typeof data.errors === "object") {
    const validationMessage = Object.values(data.errors).flat().join(" ");
    if (validationMessage) return validationMessage;
  }
  if (data?.message && typeof data.message === "string") {
    return data.message;
  }
  // Aucune réponse du serveur : réseau coupé ou serveur injoignable.
  if (error && !error.response && (error.code === "ERR_NETWORK" || error.message === "Network Error")) {
    return "Pas de connexion au serveur. Vérifiez votre réseau puis réessayez.";
  }
  return error?.message || "Une erreur est survenue.";
}
