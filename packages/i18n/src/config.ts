export const DEFAULT_NS = "translation";
export const FALLBACK_LOCALE = "en-GB";

/** The locales we ship. `label` is the native name (shown in the switcher); `flag` is an ISO-3166
 *  code (for a future flag-icons switcher). Add a locale = add a `locales/<code>/` folder + a row. */
export const SUPPORTED_LOCALES = [
  { code: "da-DK", label: "Dansk", flag: "dk" },
  { code: "de-DE", label: "Deutsch", flag: "de" },
  { code: "en-GB", label: "English (UK)", flag: "gb" },
  { code: "en-US", label: "English (US)", flag: "us" },
  { code: "es-ES", label: "Español", flag: "es" },
  { code: "fi-FI", label: "Suomi", flag: "fi" },
  { code: "fr-FR", label: "Français", flag: "fr" },
  { code: "it-IT", label: "Italiano", flag: "it" },
  { code: "nb-NO", label: "Norsk", flag: "no" },
  { code: "nl-NL", label: "Nederlands", flag: "nl" },
  { code: "pt-BR", label: "Português (Brasil)", flag: "br" },
  { code: "sv-SE", label: "Svenska", flag: "se" },
] as const;

export type LocaleCode = (typeof SUPPORTED_LOCALES)[number]["code"];

export const SUPPORTED_LOCALE_CODES: readonly LocaleCode[] = SUPPORTED_LOCALES.map(
  (l) => l.code,
);
