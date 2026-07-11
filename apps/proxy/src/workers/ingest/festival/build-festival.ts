import type { IProteusSource } from "@lindorm/proteus";
import type { PoolClient } from "pg";
import {
  Setlist,
  SetlistCategory,
  SetlistRole,
} from "../../../proteus/postgres/entities/index.js";
import {
  buildCatalogIndex,
  matchSong,
  type CatalogIndex,
} from "../setlist/match-catalog.js";
import { refreshSetlistCounts } from "../setlist/refresh-setlist-counts.js";
import { decodeRotation, type RotationTrack } from "./decode-rotation.js";
import { decodeSparkTrack, type SparkTrack } from "./decode-spark-track.js";
import { readCapture } from "./read-capture.js";

/**
 * Fortnite Festival = two independent top-level `festival` leaves, each owned by its own worker
 * (decoupled from the enchor ingest's setlist rebuild):
 *
 *   - {@link buildFestivalCatalog} → `fortnite-festival`: the matched slice of the WHOLE Festival
 *     catalog. **Append-only** — community charts appear for old Festival songs over time, so we keep
 *     retrying and only ever *add* new matches; we never remove.
 *   - {@link buildFestivalDaily} → `fortnite-festival-daily`: the matched slice of the rotating "free
 *     today" set. **Diff-then-rebuild** — the rotation flips ~daily, so we compute the target matched
 *     set each run and only clear+rebuild when it actually differs (the memberships ARE the state, so
 *     no stored "last rotation" is needed; an unchanged rotation is a read with zero writes).
 *
 * This is a Clone Hero app: Festival's own charts can't be played here, so the only value is the
 * OVERLAP — Festival songs that have a community chart on enchor. Both lists keep ONLY matched tracks
 * (unmatched Festival songs, incl. the ~105 Epic originals that will never be charted, are dropped).
 */

const CATALOG_SLUG = "fortnite-festival";
const DAILY_SLUG = "fortnite-festival-daily";

type Src = Pick<IProteusSource, "repository" | "client">;
type MatchedRow = { songId: string; artist: string; name: string };

/** findOneOrSave a top-level Festival leaf (category `festival`). Persists across ingest rebuilds — the
 *  setlist clean-slate is scoped to exclude `festival`, so these leaves are owned only here. */
const festivalLeaf = async (
  source: Src,
  slug: string,
  name: string,
  role: string,
  displayOrder: number,
): Promise<Setlist> => {
  const categories = new Map(
    (await source.repository(SetlistCategory).find({})).map((r) => [r.key, r.id]),
  );
  const roleIds = new Map(
    (await source.repository(SetlistRole).find({})).map((r) => [r.key, r.id]),
  );
  return source.repository(Setlist).findOneOrSave(
    { slug },
    {
      slug,
      name,
      categoryId: categories.get("festival")!,
      parent: null,
      roleId: roleIds.get(role)!,
      sourceName: null,
      displayOrder,
      description: null,
      artUrl: null,
    },
  );
};

/** Resolve curated title+artist tracks to catalog songs, deduped by songId (keep only matches). */
const matchTracks = (index: CatalogIndex, tracks: RotationTrack[]): MatchedRow[] => {
  const rows: MatchedRow[] = [];
  const seen = new Set<string>();
  for (const t of tracks) {
    const songId = matchSong(index, t.artist, t.title);
    if (!songId || seen.has(songId)) continue;
    seen.add(songId);
    rows.push({ songId, artist: t.artist, name: t.title });
  }
  return rows;
};

/** The songIds currently a member of a Festival leaf. */
const membershipSongIds = async (
  client: PoolClient,
  setlistId: string,
): Promise<Set<string>> => {
  const { rows } = await client.query<{ song_id: string }>(
    `SELECT song_id FROM "setlist_song" WHERE setlist_id = $1 AND song_id IS NOT NULL`,
    [setlistId],
  );
  return new Set(rows.map((r) => r.song_id));
};

/** Bulk-insert (songId) memberships into a Festival leaf. */
const insertMemberships = async (
  client: PoolClient,
  setlistId: string,
  rows: MatchedRow[],
): Promise<void> => {
  const CHUNK = 2000;
  for (let i = 0; i < rows.length; i += CHUNK) {
    const slice = rows.slice(i, i + CHUNK);
    await client.query(
      `INSERT INTO "setlist_song" (id, setlist_id, artist, name, song_id, version, created_at, updated_at)
         SELECT 'sls_' || substr(replace(gen_random_uuid()::text,'-',''), 1, 24), $1, u.artist, u.name, u.song_id, 1, now(), now()
           FROM unnest($2::text[], $3::text[], $4::text[]) AS u(artist, name, song_id)`,
      [
        setlistId,
        slice.map((r) => r.artist),
        slice.map((r) => r.name),
        slice.map((r) => r.songId),
      ],
    );
  }
};

/** True when the target set differs from what's stored (added OR removed). */
export const membershipsDiffer = (target: Set<string>, current: Set<string>): boolean =>
  target.size !== current.size || [...target].some((id) => !current.has(id));

export type FestivalCatalogResult = {
  catalog: number; // Festival catalog size (decoded spark tracks)
  matched: number; // how many overlap our catalog
  added: number; // new matches inserted this run
  epicOriginals: number;
};

/**
 * Worker 1 — the full `fortnite-festival` list. Match the whole Festival catalog against ours and
 * ADD any matches not already in the setlist. Never deletes: a Festival song that gains a community
 * chart later gets picked up on a later run; nothing is ever removed.
 */
export const buildFestivalCatalog = async (
  source: Src,
  { rawDir, sparkUrl }: { rawDir: string; sparkUrl: string },
): Promise<FestivalCatalogResult> => {
  const spark = readCapture(rawDir, sparkUrl) as Record<string, unknown>;
  const catalog: SparkTrack[] = [];
  for (const [id, entry] of Object.entries(spark)) {
    const track = decodeSparkTrack(id, entry);
    if (track) catalog.push(track);
  }

  const leaf = await festivalLeaf(
    source,
    CATALOG_SLUG,
    "Fortnite Festival",
    "official",
    1000,
  );
  const client = await source.client<PoolClient>();
  const index = await buildCatalogIndex(client);

  const matched = matchTracks(
    index,
    catalog.map((t) => ({ artist: t.artist, title: t.title })),
  );
  const existing = await membershipSongIds(client, leaf.id);
  const toAdd = matched.filter((r) => !existing.has(r.songId));

  if (toAdd.length) {
    await insertMemberships(client, leaf.id, toAdd);
    await refreshSetlistCounts(client);
  }

  return {
    catalog: catalog.length,
    matched: matched.length,
    added: toAdd.length,
    epicOriginals: catalog.filter((t) => t.isEpicOriginal).length,
  };
};

export type FestivalDailyResult = {
  daily: number; // rotation size (curated tracks in today's free set)
  matched: number; // how many overlap our catalog
  changed: boolean; // whether the stored list was rebuilt this run
  date: string | null; // the rotation date (feed `_metadata.lastUpdated`)
};

/**
 * Worker 2 — the rotating `fortnite-festival-daily` list. Compute the target matched set for the
 * current rotation feed and rebuild the list ONLY when it differs from what's stored (added or
 * removed). An unchanged rotation touches nothing.
 */
export const buildFestivalDaily = async (
  source: Src,
  { rawDir, mirrorUrl }: { rawDir: string; mirrorUrl: string },
): Promise<FestivalDailyResult> => {
  const rotation = decodeRotation(readCapture(rawDir, mirrorUrl));

  const leaf = await festivalLeaf(
    source,
    DAILY_SLUG,
    "Fortnite Festival — Free Today",
    "daily",
    1001,
  );
  const client = await source.client<PoolClient>();
  const index = await buildCatalogIndex(client);

  const matched = matchTracks(index, rotation.tracks);
  const target = new Set(matched.map((r) => r.songId));
  const current = await membershipSongIds(client, leaf.id);
  const changed = membershipsDiffer(target, current);

  if (changed) {
    await client.query(`DELETE FROM "setlist_song" WHERE setlist_id = $1`, [leaf.id]);
    if (matched.length) await insertMemberships(client, leaf.id, matched);
    await refreshSetlistCounts(client);
  }

  return {
    daily: rotation.tracks.length,
    matched: matched.length,
    changed,
    date: rotation.date,
  };
};
