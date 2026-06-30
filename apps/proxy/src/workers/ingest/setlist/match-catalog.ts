import { fold, similarity, songKey } from "@fretwork/core";
import type { PoolClient } from "pg";

/**
 * An in-memory index of the whole Song catalog for resolving a curated
 * (artist, name) — from a wiki tracklist or the Festival feed — to a catalog
 * songId. `idBySongKey` is the exact path; `idByFoldArtist` backs a conservative
 * same-folded-artist fuzzy fallback.
 */
export type CatalogIndex = {
  idBySongKey: Map<string, string>;
  idByFoldArtist: Map<string, Array<{ name: string; songId: string }>>;
};

export const buildCatalogIndex = async (client: PoolClient): Promise<CatalogIndex> => {
  const { rows } = await client.query<{
    id: string;
    song_key: string;
    artist: string;
    name: string;
  }>(`SELECT id, song_key, artist_credit artist, name FROM "Song"`);

  const idBySongKey = new Map(rows.map((s) => [s.song_key, s.id]));
  const idByFoldArtist = new Map<string, Array<{ name: string; songId: string }>>();
  for (const s of rows) {
    const fa = fold(s.artist);
    (idByFoldArtist.get(fa) ?? idByFoldArtist.set(fa, []).get(fa)!).push({
      name: fold(s.name),
      songId: s.id,
    });
  }
  return { idBySongKey, idByFoldArtist };
};

/**
 * Resolve a curated (artist, name) to a catalog songId: exact songKey first, then
 * a conservative same-folded-artist fuzzy match (similarity >= 0.9). null when no
 * candidate — "missing" (the song is on the list but isn't charted on enchor).
 */
export const matchSong = (
  index: CatalogIndex,
  artist: string,
  name: string,
): string | null => {
  const exact = index.idBySongKey.get(songKey(artist, name));
  if (exact) return exact;

  const target = fold(name);
  for (const candidate of index.idByFoldArtist.get(fold(artist)) ?? []) {
    if (similarity(target, candidate.name) >= 0.9) return candidate.songId;
  }
  return null;
};
