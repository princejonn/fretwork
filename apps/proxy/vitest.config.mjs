import { createVitestConfig } from "../../vitest.config.base.mjs";

// decorators: proteus entities (@Entity/@Field) need the swc decorator transform.
export default createVitestConfig({ decorators: true });
