// Author-credit parsing. enchor stores co-credits as one string
// ("Neversoft, Harmonix, Justin?"); Bridge keeps it whole, but our schema
// deduplicates authors into their own table, so we split + normalize here.

/** Separators that join co-credits: comma, &, /, +, "feat."/"ft."/"vs.". */
const AUTHOR_SEPARATORS = /\s*(?:,|&|\/|\+|\b(?:feat|ft|vs)\b\.?)\s*/i;

/** Split a author credit string into individual author display names. */
export const splitAuthors = (author: string | null | undefined): string[] =>
  (author ?? "")
    .split(AUTHOR_SEPARATORS)
    .map((part) => part.trim())
    .filter((part) => part.length > 0);

/**
 * Normalized key for author dedupe / find-or-create: NFKD-strip diacritics,
 * lowercase, drop apostrophes, `&` → "and", strip to alphanumerics. So
 * "Neversoft" / "neversoft" / "Neversoft " all collapse to "neversoft".
 */
export const normalizeAuthorName = (name: string | null | undefined): string =>
  (name ?? "")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[''`]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "");
