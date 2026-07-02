/**
 * Parse a 4-digit year string to a number; null for anything else (enchor uses
 * "?", ranges like "1994-1995", empty strings, etc.). Kept strict so the numeric
 * `yearNum` column stays sortable/filterable without lexicographic surprises.
 * Also clamps to a plausible music-era range (1900–2100) so junk sentinels/jokes
 * like 9999 / 6969 / 5555 don't sort to the top on year-desc.
 */
export const parseYear = (year: string | null | undefined): number | null => {
  if (!year || !/^\d{4}$/.test(year)) return null;
  const n = Number(year);
  return n >= 1900 && n <= 2100 ? n : null;
};
