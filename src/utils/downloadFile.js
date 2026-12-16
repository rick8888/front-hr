import apiClient from "../services/api.js";

/**
 * Télécharge un fichier de l'API (nom repris de Content-Disposition).
 * `config` complète la requête Axios (méthode, corps…) ; GET par défaut.
 */
export async function downloadFile(path, fallbackName, config = {}) {
  let response;
  try {
    response = await apiClient.request({ url: path, method: "get", ...config, responseType: "blob" });
  } catch (error) {
    throw await withJsonBody(error);
  }
  const disposition = response.headers?.["content-disposition"] || "";
  const match = disposition.match(/filename="?([^";]+)"?/);
  const url = URL.createObjectURL(response.data);
  const link = document.createElement("a");
  link.href = url;
  link.download = match ? match[1] : fallbackName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

/** En mode « blob », le message d'erreur JSON de l'API arrive lui aussi en Blob : on le relit. */
async function withJsonBody(error) {
  const body = error?.response?.data;
  if (body instanceof Blob) {
    try {
      error.response.data = JSON.parse(await body.text());
    } catch {
      // Réponse non JSON : l'erreur d'origine est conservée.
    }
  }
  return error;
}
