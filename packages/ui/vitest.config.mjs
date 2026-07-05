import react from "@vitejs/plugin-react";
import { mergeConfig } from "vitest/config";
import { createVitestConfig } from "../../vitest.config.base.mjs";

export default mergeConfig(createVitestConfig(), {
  plugins: [react()],
  test: {
    globals: true,
    environment: "jsdom",
    include: ["src/**/*.test.{ts,tsx}"],
    setupFiles: ["./vitest.setup.ts"],
  },
});
