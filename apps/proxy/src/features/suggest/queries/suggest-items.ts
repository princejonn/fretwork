import type { SuggestItem, SuggestKind } from "@fretwork/contract";
import type { IProteusSession } from "@lindorm/proteus";
import type { PoolClient } from "pg";
import { escapeLike } from "../../../utils/escape-like.js";

// Per-kind query → { id, name, songs }, name-ILIKE filtered ($1), ranked by the song count DESC (the
// prominence signal — subscription `popularity` is ~0 in this catalog), capped ($2). artist/album/
// genre have a stored `song_count`; author has none so it uses its `chart_count`; `source` is Chart's
// free-text pack name (no entity — id = the name), counted live.
const QUERIES: Record<SuggestKind, string> = {
  artist: `SELECT id, name, song_count AS songs FROM "artist" WHERE name ILIKE $1 ORDER BY songs DESC, name ASC LIMIT $2`,
  album: `SELECT id, name, song_count AS songs FROM "album" WHERE name ILIKE $1 ORDER BY songs DESC, name ASC LIMIT $2`,
  genre: `SELECT id, name, song_count AS songs FROM "genre" WHERE name ILIKE $1 ORDER BY songs DESC, name ASC LIMIT $2`,
  // author carries `official` (studio flag) — the settings picker keeps it for the chart pick.
  author: `SELECT id, name, chart_count AS songs, is_official AS official FROM "author" WHERE name ILIKE $1 ORDER BY songs DESC, name ASC LIMIT $2`,
  source: `SELECT source AS id, source AS name, COUNT(DISTINCT song_id)::int AS songs FROM "chart" WHERE source ILIKE $1 GROUP BY source ORDER BY songs DESC, source ASC LIMIT $2`,
};

// Resolve-by-id: the same projection, filtered by `id = ANY($1)` (source's id IS its pack name).
// Hydrates chip names when the search URL carries only ids.
const RESOLVE_QUERIES: Record<SuggestKind, string> = {
  artist: `SELECT id, name, song_count AS songs FROM "artist" WHERE id = ANY($1)`,
  album: `SELECT id, name, song_count AS songs FROM "album" WHERE id = ANY($1)`,
  genre: `SELECT id, name, song_count AS songs FROM "genre" WHERE id = ANY($1)`,
  author: `SELECT id, name, chart_count AS songs, is_official AS official FROM "author" WHERE id = ANY($1)`,
  source: `SELECT source AS id, source AS name, COUNT(DISTINCT song_id)::int AS songs FROM "chart" WHERE source = ANY($1) GROUP BY source`,
};

type SuggestRow = {
  id: string;
  name: string;
  songs: number | string;
  official?: boolean;
};
const toItem = (r: SuggestRow): SuggestItem => ({
  id: r.id,
  name: r.name,
  songs: Number(r.songs),
  ...(typeof r.official === "boolean" ? { official: r.official } : {}),
});

/** Typeahead suggestions of `kind` matching `q` (case-insensitive contains), most-popular first,
 *  capped at `limit`. Each row is `{ id, name, songs }`. */
export const suggestItems = async (
  source: IProteusSession,
  kind: SuggestKind,
  q: string,
  limit: number,
): Promise<SuggestItem[]> => {
  const client = await source.client<PoolClient>();
  try {
    const res = await client.query<SuggestRow>(QUERIES[kind], [
      `%${escapeLike(q)}%`,
      limit,
    ]);
    return res.rows.map(toItem);
  } finally {
    client.release();
  }
};

/** Resolve `kind` items by id (chip-name hydration from an id-only URL). Returns `{id,name,songs}` for
 *  the ids that exist; order isn't guaranteed (the caller maps by id). */
export const resolveItems = async (
  source: IProteusSession,
  kind: SuggestKind,
  ids: string[],
): Promise<SuggestItem[]> => {
  if (ids.length === 0) return [];
  const client = await source.client<PoolClient>();
  try {
    const res = await client.query<SuggestRow>(RESOLVE_QUERIES[kind], [ids]);
    return res.rows.map(toItem);
  } finally {
    client.release();
  }
};
