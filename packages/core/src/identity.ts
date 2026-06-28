// Song-identity folding + similarity. Ported verbatim from Bridge's auto.service
// (hand-rolled, no deps) so the proxy (ingest grouping) and the client (local
// catalog matching) share one definition of "the same song".

/**
 * Fold a name/artist for grouping/matching: NFKD-strip diacritics, lowercase,
 * drop parentheticals, normalize `&` → "and", drop a leading "the", then strip
 * everything that isn't a Unicode letter or number. e.g. "Master of Puppets
 * (Live)" and "Master of Puppets" both fold to "masterofpuppets".
 *
 * Adapted from Bridge's auto.service fold, but **Unicode-aware** (`\p{L}\p{N}`
 * rather than `a-z0-9`) so non-Latin titles (CJK, Cyrillic, …) keep their
 * characters and group by their real identity instead of folding to "".
 */
export const fold = (value: string | null | undefined): string =>
  (value ?? "")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/&/g, " and ")
    .replace(/^\s*the\s+/, "")
    .replace(/[^\p{L}\p{N}]+/gu, "");

/** Grouping identity stored per chart at ingest: folded artist + "|" + folded name. */
export const songKey = (
  artist: string | null | undefined,
  name: string | null | undefined,
): string => `${fold(artist)}|${fold(name)}`;

/**
 * True when a songKey carries no identity — both artist and name folded to
 * nothing (e.g. a symbol-only title). Such charts have nothing to group or
 * search on, so ingest **skips them** (not grouped, not indexed).
 */
export const isDegenerateSongKey = (key: string): boolean => key === "|";

/** Levenshtein edit distance (two-row DP). */
export const levenshtein = (a: string, b: string): number => {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  let prev = Array.from({ length: n + 1 }, (_, i) => i);
  let curr = new Array<number>(n + 1);

  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    [prev, curr] = [curr, prev];
  }
  return prev[n];
};

/** Similarity of two strings (0–1): 1 − normalized edit distance. */
export const similarity = (a: string, b: string): number => {
  const maxLen = Math.max(a.length, b.length);
  if (maxLen === 0) return 1;
  return 1 - levenshtein(a, b) / maxLen;
};

/** Song-identity match floors (from Bridge's auto.service). */
export const NAME_SIMILARITY_FLOOR = 0.75;
export const ARTIST_SIMILARITY_FLOOR = 0.8;

export type SongIdentity = {
  name: string | null | undefined;
  artist: string | null | undefined;
};

/**
 * True when two (artist, name) pairs are the same song within the auto.service
 * floors (folded name ≥ 0.75, folded artist ≥ 0.8). Used to resolve setlist /
 * festival membership against the catalog.
 */
export const isSameSong = (a: SongIdentity, b: SongIdentity): boolean =>
  similarity(fold(a.name), fold(b.name)) >= NAME_SIMILARITY_FLOOR &&
  similarity(fold(a.artist), fold(b.artist)) >= ARTIST_SIMILARITY_FLOOR;
