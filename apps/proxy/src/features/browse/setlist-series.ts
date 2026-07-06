/** Franchise groupings for the setlists browse page. Codes, not labels — the client renders section
 *  headers via i18n (`setlistSeries.<code>`) and shows them in this order (also the sort rank). */
export const SETLIST_SERIES = ["guitarHero", "rockBand", "other", "community"] as const;
export type SetlistSeries = (typeof SETLIST_SERIES)[number];

/**
 * The franchise a top-level setlist groups under, from its category + name. Mainline `Rock Band N`
 * and every `Guitar Hero …` get their own headers; band/Lego tie-ins + Band Hero + the spin-offs
 * (Blitz, AC/DC Live) fall to "other"; community customs are "community". null = no series concept
 * (e.g. festival, which has its own page).
 */
export const setlistSeries = (
  categoryKey: string,
  name: string,
): SetlistSeries | null => {
  if (categoryKey === "custom") return "community";
  if (categoryKey !== "game") return null;
  if (name.startsWith("Guitar Hero")) return "guitarHero";
  if (/^Rock Band \d/.test(name)) return "rockBand";
  return "other";
};

/** Sort rank for the series sections (Guitar Hero → Rock Band → Other → Community; null last). */
export const seriesRank = (series: SetlistSeries | null): number =>
  series ? SETLIST_SERIES.indexOf(series) : SETLIST_SERIES.length;
