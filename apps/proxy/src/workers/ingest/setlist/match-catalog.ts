import { fold, similarity, songKey } from "@fretwork/core";
import type { PoolClient } from "pg";

/**
 * A TRAILING feat. clause on a song name: `(feat. X)`, `[ft. Y & Z]`,
 * `(featuring …)`. Only an EXPLICIT feat/ft/featuring keyword counts — a plain
 * trailing parenthetical is NOT a feature credit. The catalog holds e.g. "Uptown
 * Funk (Mark Ronson & Bruno Mars Cover)" by "Kartikeya"; reading artists out of
 * that would credit a COVER band's title with the original artists and match the
 * wrong song. `\b` after the keyword keeps "(Feature Film)" out.
 */
const FEAT_CLAUSE = /[([]\s*(?:featuring|feat|ft)\b\.?\s*(.+?)\s*[)\]]\s*$/i;

/** Name separators inside a feat. clause: "A, B & C", "A and B", "A x B". */
const FEAT_SEPARATOR = /\s*,\s*|\s*&\s*|\s+and\s+|\s+x\s+/i;

/** A catalog song keyed by its base name: who's credited on it, primary + featured. */
export type CatalogEntry = {
  songId: string;
  /** folded `artist_credit` — the primary artist */
  artist: string;
  /** folded artists named in the name's trailing feat. clause (empty when there is none) */
  featured: Set<string>;
};

/**
 * An in-memory index of the whole Song catalog for resolving a curated
 * (artist, name) — from a wiki tracklist or the Festival feed — to a catalog
 * songId. `idBySongKey` is the exact path; `idByFoldArtist` backs a conservative
 * same-folded-artist fuzzy fallback; `entriesByBaseName` backs the last-resort
 * featured-artist fallback (see {@link matchSong}).
 */
export type CatalogIndex = {
  idBySongKey: Map<string, string>;
  idByFoldArtist: Map<string, Array<{ name: string; songId: string }>>;
  entriesByBaseName: Map<string, Array<CatalogEntry>>;
};

/** The folded song name with a trailing feat. clause stripped ("Start a Band (feat. Keith Urban)" → "startaband"). */
const foldBaseName = (name: string): string => fold(name.replace(FEAT_CLAUSE, " "));

/** The folded artists credited in a trailing feat. clause — empty for any other name. */
const featuredArtists = (name: string): Set<string> => {
  const clause = FEAT_CLAUSE.exec(name)?.[1];
  if (!clause) return new Set();
  return new Set(
    clause
      .split(FEAT_SEPARATOR)
      .map(fold)
      .filter((a) => a.length > 0),
  );
};

/**
 * The ceiling on `similarity(a, b)`, computed without the edit distance: levenshtein is at
 * least the length difference, so this is `similarity` with that lower bound substituted in.
 * A cheap prefilter that skips the O(n·m) levenshtein for the vast majority of the catalog —
 * and it mirrors `similarity`'s own arithmetic, so a candidate scoring exactly the floor
 * survives it (a `diff <= (1 - floor) * maxLen` form fails that on floating point).
 */
const maxSimilarity = (a: string, b: string): number => {
  const maxLen = Math.max(a.length, b.length);
  if (maxLen === 0) return 1;
  return 1 - Math.abs(a.length - b.length) / maxLen;
};

/** The songId of the first entry the folded artist is credited on — primary before featured. */
const creditedTo = (entries: Array<CatalogEntry>, artist: string): string | null =>
  entries.find((e) => e.artist === artist)?.songId ??
  entries.find((e) => e.featured.has(artist))?.songId ??
  null;

const FUZZY_FLOOR = 0.9;

export const buildCatalogIndex = async (client: PoolClient): Promise<CatalogIndex> => {
  const { rows } = await client.query<{
    id: string;
    song_key: string;
    artist: string;
    name: string;
  }>(`SELECT id, song_key, artist_credit artist, name FROM "song"`);

  const idBySongKey = new Map(rows.map((s) => [s.song_key, s.id]));
  const idByFoldArtist = new Map<string, Array<{ name: string; songId: string }>>();
  const entriesByBaseName = new Map<string, Array<CatalogEntry>>();
  for (const s of rows) {
    const fa = fold(s.artist);
    (idByFoldArtist.get(fa) ?? idByFoldArtist.set(fa, []).get(fa)!).push({
      name: fold(s.name),
      songId: s.id,
    });

    const base = foldBaseName(s.name);
    if (!base) continue;
    (entriesByBaseName.get(base) ?? entriesByBaseName.set(base, []).get(base)!).push({
      songId: s.id,
      artist: fa,
      featured: featuredArtists(s.name),
    });
  }
  return { idBySongKey, idByFoldArtist, entriesByBaseName };
};

/**
 * Resolve a curated (artist, name) to a catalog songId:
 *
 * 1. exact songKey;
 * 2. a conservative same-folded-artist fuzzy name match (similarity >= 0.9);
 * 3. last resort, the FEATURED-ARTIST fallback: curated lists credit the featured
 *    artist as the primary ("Keith Urban" — "Start a Band") while the catalog credits
 *    the real primary and puts the guest in the name ("Brad Paisley" — "Start a Band
 *    (feat. Keith Urban)"), which 1 and 2 can never reconcile. So match on the BASE
 *    name (feat. clause stripped; exact, else similarity >= 0.9) and accept only when
 *    the curated artist is the candidate's primary OR one of the artists its feat.
 *    clause explicitly names.
 *
 * null when no candidate — "missing" (the song is on the list but isn't charted on enchor).
 */
export const matchSong = (
  index: CatalogIndex,
  artist: string,
  name: string,
): string | null => {
  const exact = index.idBySongKey.get(songKey(artist, name));
  if (exact) return exact;

  const target = fold(name);
  const foldedArtist = fold(artist);
  for (const candidate of index.idByFoldArtist.get(foldedArtist) ?? []) {
    if (similarity(target, candidate.name) >= FUZZY_FLOOR) return candidate.songId;
  }

  // ── featured-artist fallback ──────────────────────────────────────────────
  const base = foldBaseName(name);
  if (!base || !foldedArtist) return null;

  const named = creditedTo(index.entriesByBaseName.get(base) ?? [], foldedArtist);
  if (named) return named;

  for (const [candidateBase, entries] of index.entriesByBaseName) {
    if (candidateBase === base) continue; // exact base already tried
    if (maxSimilarity(base, candidateBase) < FUZZY_FLOOR) continue;
    if (similarity(base, candidateBase) < FUZZY_FLOOR) continue;
    const fuzzy = creditedTo(entries, foldedArtist);
    if (fuzzy) return fuzzy;
  }
  return null;
};
