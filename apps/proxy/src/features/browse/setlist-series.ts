/** Franchise groupings for the setlists browse page. Codes, not labels — the client renders section
 *  headers via i18n (`setlistSeries.<code>`) and shows them in this order (also the sort rank). */
export const SETLIST_SERIES = ["guitarHero", "rockBand", "other", "community"] as const;
export type SetlistSeries = (typeof SETLIST_SERIES)[number];

// The mainline Guitar Hero discs get the "Guitar Hero" header (ordered by games.json displayOrder).
// Everything else Guitar-Hero-branded — the band/spin-off editions (Metallica, Aerosmith, Van Halen,
// Smash Hits, Rocks the 80s) and the On Tour handhelds — is not mainline, so it falls to "other".
const GUITAR_HERO_MAINLINE = new Set([
  "Guitar Hero I",
  "Guitar Hero II",
  "Guitar Hero III",
  "Guitar Hero 5",
  "Guitar Hero World Tour",
  "Guitar Hero Live",
  "Guitar Hero: Warriors of Rock",
]);

/**
 * The franchise a top-level setlist groups under, from its category + name. The mainline Guitar Hero
 * discs and `Rock Band N` (1–4) get their own headers; every other game — band/Lego tie-ins, Band
 * Hero, the GH band editions + On Tour handhelds, Blitz, AC/DC Live — falls to "other"; community
 * customs are "community". null = no series concept (e.g. festival, which has its own page).
 */
export const setlistSeries = (
  categoryKey: string,
  name: string,
): SetlistSeries | null => {
  if (categoryKey === "custom") return "community";
  if (categoryKey !== "game") return null;
  if (GUITAR_HERO_MAINLINE.has(name)) return "guitarHero";
  if (/^Rock Band \d/.test(name)) return "rockBand";
  return "other";
};

/** Sort rank for the series sections (Guitar Hero → Rock Band → Other → Community; null last). */
export const seriesRank = (series: SetlistSeries | null): number =>
  series ? SETLIST_SERIES.indexOf(series) : SETLIST_SERIES.length;
