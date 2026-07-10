import react from "@vitejs/plugin-react";
import { defineConfig, externalizeDepsPlugin } from "electron-vite";

// Three build roots. electron-vite auto-detects the entries by convention:
//   main     -> src/main/index.ts        (Node, full privilege)
//   preload  -> src/preload/index.ts     (isolated bridge)
//   renderer -> src/renderer/index.html  (Chromium, no Node)
// externalizeDepsPlugin keeps node_modules external in main/preload (electron + built-ins aren't
// bundled). The renderer reuses the web Vite + React setup; a high dev port keeps it clear of the
// web app (5173) and the dev proxy (53000).
export default defineConfig({
  main: { plugins: [externalizeDepsPlugin()] },
  preload: {
    plugins: [externalizeDepsPlugin()],
    // A sandboxed preload (webPreferences.sandbox: true) MUST be CommonJS — Electron can't load an
    // ESM preload in the sandbox. Force `.cjs` so it loads regardless of the package's ESM default.
    build: {
      rollupOptions: { output: { format: "cjs", entryFileNames: "[name].cjs" } },
    },
  },
  renderer: {
    plugins: [react()],
    server: { port: 55173 },
  },
});
