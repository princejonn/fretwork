// Copy the shared @fretwork/i18n locale files into the renderer's public/locales so electron-vite
// serves them at /locales (dev) and bundles them into out/renderer/locales (build) for the i18next
// http backend. Run on predev/prebuild; the target is gitignored. Mirrors apps/web/scripts.
import { cpSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const src = resolve(here, "../../../packages/i18n/locales");
const dest = resolve(here, "../src/renderer/public/locales");

cpSync(src, dest, { recursive: true, force: true });
console.log(`synced locales → ${dest}`);
