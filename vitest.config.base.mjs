import swc from "unplugin-swc";
import { defineConfig } from "vitest/config";

// unplugin-swc lowers TypeScript stage-3 decorators to __esDecorate helpers,
// which vitest's default oxc transformer does not yet do. Packages that rely on
// decorator syntax (proteus @Entity/@Field) opt in via { decorators: true }.
const swcDecoratorPlugin = () =>
  swc.vite({
    jsc: {
      parser: { syntax: "typescript", decorators: true },
      target: "es2022",
      transform: { decoratorVersion: "2022-03" },
      keepClassNames: true,
    },
  });

// Shared vitest config for every workspace package. Each package re-exports this
// from its own vitest.config.mjs so turbo can run `vitest run` per package.
export const createVitestConfig = ({ decorators = false, setupFiles = [] } = {}) =>
  defineConfig({
    plugins: decorators ? [swcDecoratorPlugin()] : [],
    oxc: decorators ? false : undefined,
    test: {
      environment: "node",
      include: ["src/**/*.test.ts"],
      exclude: ["**/dist/**", "**/node_modules/**"],
      setupFiles,
      globalSetup: ["../../vitest.global-setup.mjs"],
      coverage: {
        provider: "v8",
        reporter: ["lcov"],
        reportsDirectory: "../../.vitest/coverage",
        include: ["src/**/*.ts"],
        exclude: ["**/*.test.ts", "**/dist/**", "**/node_modules/**"],
      },
    },
  });
