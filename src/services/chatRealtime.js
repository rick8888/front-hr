import Echo from "laravel-echo";
import apiClient from "./api.js";

export function createChatRealtime() {
  const key = import.meta.env.VITE_REVERB_APP_KEY;
  if (!key) {
    throw new Error("VITE_REVERB_APP_KEY is not configured.");
  }

  const apiBaseUrl = apiClient.defaults.baseURL.replace(/\/api\/v1\/?$/, "");

  return new Echo({
    broadcaster: "reverb",
    key,
    wsHost: import.meta.env.VITE_REVERB_HOST || window.location.hostname,
    wsPort: Number(import.meta.env.VITE_REVERB_PORT || 8080),
    wssPort: Number(import.meta.env.VITE_REVERB_PORT || 8080),
    forceTLS: (import.meta.env.VITE_REVERB_SCHEME || "http") === "https",
    enabledTransports: ["ws", "wss"],
    // Autorisation des canaux privés via apiClient : jeton Bearer ou session
    // cookie selon VITE_AUTH_MODE, sans lire le jeton ici.
    authorizer: (channel) => ({
      authorize: (socketId, callback) => {
        apiClient
          .post(
            `${apiBaseUrl}/broadcasting/auth`,
            { socket_id: socketId, channel_name: channel.name },
            { skipAuthRedirect: true },
          )
          .then((response) => callback(null, response.data))
          .catch((error) => callback(error, null));
      },
    }),
  });
}
