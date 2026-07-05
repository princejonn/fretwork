import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// The app calls the proxy directly at its host (VITE_API_BASE_URL, default http://localhost:53000);
// the proxy's config-driven CORS allows the dev origin. No dev reverse-proxy — the client is honest
// about where the API lives, and endpoints keep their own version prefix.
//
// Translations live in the shared @fretwork/i18n package and are synced into `public/locales`
// (predev/prebuild) so Vite serves them at /locales for the i18next http backend, dev + prod alike.
export default defineConfig({
  plugins: [react()],
  server: { port: 5173 },
});
