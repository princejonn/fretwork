// Type-safe translation keys: bind i18next's key inference to the en-GB resource shape, so `t("…")`
// autocompletes and rejects unknown keys across every consumer.
import type enGB from "../locales/en-GB/translation.json";

declare module "i18next" {
  interface CustomTypeOptions {
    defaultNS: "translation";
    resources: { translation: typeof enGB };
  }
}
