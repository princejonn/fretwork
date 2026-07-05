export const DEFAULT_NS = "translation";
export const FALLBACK_LOCALE = "en-GB";

/** The locales we ship. `flag` is an ISO-3166 code (for a future flag-icons switcher). Nordic
 *  audience first — English + Norwegian to start; add a locale = add a `locales/<code>/` folder. */
export const SUPPORTED_LOCALES = [
  { code: "en-GB", label: "English", flag: "gb" },
  { code: "nb-NO", label: "Norsk", flag: "no" },
] as const;

export type LocaleCode = (typeof SUPPORTED_LOCALES)[number]["code"];

export const SUPPORTED_LOCALE_CODES: readonly LocaleCode[] = SUPPORTED_LOCALES.map(
  (l) => l.code,
);
