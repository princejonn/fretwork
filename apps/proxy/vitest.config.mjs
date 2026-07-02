import { mergeConfig } from "vitest/config";
import { createVitestConfig } from "../../vitest.config.base.mjs";

// decorators: proteus entities (@Entity/@Field) need the swc decorator transform.
// inline @lindorm/pylon + @lindorm/scanner so vitest transforms them: pylon's route
// scanner (`@lindorm/scanner`) imports .ts route files by absolute path, and only a
// vite-transformed importer resolves their TS-style ".js" schema imports. As plain
// registry copies they're external/native-ESM and can't (worked before only because
// the file:-linked install put them in vite's graph). The real tsx server is fine.
export default mergeConfig(createVitestConfig({ decorators: true }), {
  test: { server: { deps: { inline: [/@lindorm\/(pylon|scanner)/] } } },
});
