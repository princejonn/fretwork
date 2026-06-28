// Charter-credit parsing. enchor stores co-credits as one string
// ("Neversoft, Harmonix, Justin?"); Bridge keeps it whole, but our schema
// deduplicates charters into their own table, so we split + normalize here.

/** Separators that join co-credits: comma, &, /, +, "feat."/"ft."/"vs.". */
const CHARTER_SEPARATORS = /\s*(?:,|&|\/|\+|\b(?:feat|ft|vs)\b\.?)\s*/i;

/** Split a charter credit string into individual charter display names. */
export const splitCharters = (charter: string | null | undefined): string[] =>
  (charter ?? "")
    .split(CHARTER_SEPARATORS)
    .map((part) => part.trim())
    .filter((part) => part.length > 0);

/**
 * Normalized key for charter dedupe / find-or-create: NFKD-strip diacritics,
 * lowercase, drop apostrophes, `&` → "and", strip to alphanumerics. So
 * "Neversoft" / "neversoft" / "Neversoft " all collapse to "neversoft".
 */
export const normalizeCharterName = (name: string | null | undefined): string =>
  (name ?? "")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[''`]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "");
