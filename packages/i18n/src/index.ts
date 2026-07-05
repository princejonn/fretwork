// @fretwork/i18n — the shared i18next setup + translation resources for every Fretwork client.
// Importing this module initialises the singleton (side-effect); consumers then use react-i18next's
// `useTranslation()` directly. Locale resources live in `locales/<code>/translation.json`.
import "./i18n";

export { i18n } from "./i18n";
export {
  DEFAULT_NS,
  FALLBACK_LOCALE,
  SUPPORTED_LOCALES,
  SUPPORTED_LOCALE_CODES,
  type LocaleCode,
} from "./config";
