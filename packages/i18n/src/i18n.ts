import i18next from "i18next";
import languageDetector from "i18next-browser-languagedetector";
import httpBackend from "i18next-http-backend";
import { initReactI18next } from "react-i18next";
import fallbackTranslation from "../locales/en-GB/translation.json";
import { DEFAULT_NS, FALLBACK_LOCALE, SUPPORTED_LOCALE_CODES } from "./config";

// The other 11 locales are fetched over HTTP from the app's own static `/locales/<lng>/<ns>.json`
// (served by Vite in dev, the static host / Storybook in prod) — decoupled from the JS bundle, so
// copy changes don't need a rebuild. The FALLBACK locale (en-GB) is instead BUNDLED in-memory as the
// source-of-truth resource: always available synchronously (no flash of raw keys before the backend
// loads, no missing copy if a fetch fails, and it works with no HTTP server in tests) — which is why
// components use bare `t("key")` with no inline `defaultValue`. `partialBundledLanguages` lets the
// http-backend still load the current language on top of the bundled fallback.
// No localStorage: no translation cache and no language persistence for now (kept deliberately simple;
// language detection is in-memory only).
if (!i18next.isInitialized) {
  void i18next
    .use(httpBackend)
    .use(languageDetector)
    .use(initReactI18next)
    .init({
      backend: { loadPath: "/locales/{{lng}}/{{ns}}.json" },
      detection: { order: ["navigator", "htmlTag"], caches: [] },
      defaultNS: DEFAULT_NS,
      fallbackLng: FALLBACK_LOCALE,
      supportedLngs: SUPPORTED_LOCALE_CODES,
      load: "currentOnly",
      partialBundledLanguages: true,
      resources: { [FALLBACK_LOCALE]: { [DEFAULT_NS]: fallbackTranslation } },
      interpolation: { escapeValue: false },
      react: { useSuspense: false },
    });
}

export const i18n = i18next;
