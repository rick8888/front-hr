import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import { VitePWA } from "vite-plugin-pwa";
import path from "path";

export default defineConfig({
  plugins: [
    vue(),
    // Application installable (PWA) : l'interface est mise en cache par le
    // service worker pour s'ouvrir sans réseau. Les données de l'API ne passent
    // jamais par ce cache (voir src/services/offline/ pour le libre-service).
    VitePWA({
      registerType: "autoUpdate",
      injectRegister: "auto",
      includeAssets: ["favicon.png", "brand/bravorh-app-icon.png"],
      manifest: {
        name: "Bravo RH",
        short_name: "Bravo RH",
        description: "Libre-service RH : bulletins de paie, congés, pointage et documents.",
        lang: "fr",
        start_url: "/",
        scope: "/",
        display: "standalone",
        orientation: "portrait",
        background_color: "#ffffff",
        theme_color: "#3157d5",
        icons: [
          { src: "/brand/pwa-192.png", sizes: "192x192", type: "image/png" },
          { src: "/brand/pwa-512.png", sizes: "512x512", type: "image/png" },
          { src: "/brand/pwa-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,png,svg,ico,woff2}"],
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
        navigateFallback: "/index.html",
        navigateFallbackDenylist: [/^\/api\//, /^\/sanctum\//, /^\/storage\//],
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          {
            // Police Inter (CDN) : réutilisée hors-ligne.
            urlPattern: /^https:\/\/rsms\.me\/.*/i,
            handler: "CacheFirst",
            options: {
              cacheName: "fonts",
              expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
      devOptions: { enabled: false },
    }),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    port: 5173,
    open: true,
  },
});
