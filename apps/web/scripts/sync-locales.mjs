// Copy the shared @fretwork/i18n locale files into public/locales so Vite serves them at /locales
// (the i18next http backend fetches them). Run on predev/prebuild; the target is gitignored.
import { cpSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const src = resolve(here, "../../../packages/i18n/locales");
const dest = resolve(here, "../public/locales");

cpSync(src, dest, { recursive: true, force: true });
console.log(`synced locales → ${dest}`);
