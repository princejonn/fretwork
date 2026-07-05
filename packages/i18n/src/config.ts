export const DEFAULT_NS = "translation";
export const FALLBACK_LOCALE = "en-GB";

/** The locales we ship. `label` is the native name (shown in the switcher); `flag` is an ISO-3166
 *  code (for a future flag-icons switcher). Add a locale = add a `locales/<code>/` folder + a row. */
export const SUPPORTED_LOCALES = [
  { code: "en-GB", label: "English (UK)", flag: "gb" },
  { code: "en-US", label: "English (US)", flag: "us" },
  { code: "da-DK", label: "Dansk", flag: "dk" },
  { code: "de-DE", label: "Deutsch", flag: "de" },
  { code: "fr-FR", label: "Français", flag: "fr" },
  { code: "nb-NO", label: "Norsk", flag: "no" },
  { code: "sv-SE", label: "Svenska", flag: "se" },
] as const;

export type LocaleCode = (typeof SUPPORTED_LOCALES)[number]["code"];

export const SUPPORTED_LOCALE_CODES: readonly LocaleCode[] = SUPPORTED_LOCALES.map(
  (l) => l.code,
);
