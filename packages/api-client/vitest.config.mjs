import react from "@vitejs/plugin-react";
import { mergeConfig } from "vitest/config";
import { createVitestConfig } from "../../vitest.config.base.mjs";

// React + jsdom over the shared base: adds the react plugin (JSX automatic runtime)
// and a DOM environment so hook tests can render a provider tree.
export default mergeConfig(createVitestConfig(), {
  plugins: [react()],
  test: {
    globals: true,
    environment: "jsdom",
    include: ["src/**/*.test.{ts,tsx}"],
    setupFiles: ["./vitest.setup.ts"],
  },
});
