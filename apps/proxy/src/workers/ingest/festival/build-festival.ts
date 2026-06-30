import type { IProteusSource } from "@lindorm/proteus";
import type { PoolClient } from "pg";
import {
  Setlist,
  SetlistCategory,
  SetlistRole,
} from "../../../proteus/postgres/entities/index.js";
import { buildCatalogIndex, matchSong } from "../setlist/match-catalog.js";
import { refreshSetlistCounts } from "../setlist/refresh-setlist-counts.js";
import { decodeRotation } from "./decode-rotation.js";
import { decodeSparkTrack, type SparkTrack } from "./decode-spark-track.js";
import { readCapture } from "./read-capture.js";

export type FestivalBuildOptions = {
  rawDir: string;
  sparkUrl: string;
  mirrorUrl: string;
};

export type FestivalBuildResult = {
  catalog: number;
  catalogMatched: number;
  epicOriginals: number;
  daily: number;
  dailyMatched: number;
  dailyDate: string | null;
};

/**
 * Build the two Fortnite Festival setlists from the captured feeds, over the
 * already-loaded catalog. This is a Clone Hero app: Festival's own charts can't
 * be played here, so the only value is the *overlap* — Festival songs that have a
 * community chart on enchor. We therefore keep ONLY matched tracks (a track is a
 * curated title+artist resolved to a catalog song); unmatched Festival songs,
 * including the ~105 Epic originals that will never be charted, are dropped rather
 * than stored as dead "missing" rows. Two top-level leaves (category `festival`):
 * the matched slice of the full catalog, and the matched slice of the rotating
 * "free today" set. Must run AFTER buildSetlists in the same pass — that
 * clean-slates every setlist, so these are recreated each build (idempotent).
 */
export const buildFestival = async (
  source: IProteusSource,
  { rawDir, sparkUrl, mirrorUrl }: FestivalBuildOptions,
): Promise<FestivalBuildResult> => {
  const catalog: SparkTrack[] = [];
  const spark = readCapture(rawDir, sparkUrl) as Record<string, unknown>;
  for (const [id, entry] of Object.entries(spark)) {
    const track = decodeSparkTrack(id, entry);
    if (track) catalog.push(track);
  }
  const rotation = decodeRotation(readCapture(rawDir, mirrorUrl));

  const categories = new Map(
    (await source.repository(SetlistCategory).find({})).map((r) => [r.key, r.id]),
  );
  const roleIds = new Map(
    (await source.repository(SetlistRole).find({})).map((r) => [r.key, r.id]),
  );
  const setlistRepo = source.repository(Setlist);
  const client = await source.client<PoolClient>();

  try {
    const leaf = (slug: string, name: string, role: string, displayOrder: number) =>
      setlistRepo.findOneOrSave(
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

    const official = await leaf(
      "fortnite-festival",
      "Fortnite Festival",
      "official",
      1000,
    );
    const daily = await leaf(
      "fortnite-festival-daily",
      "Fortnite Festival — Free Today",
      "daily",
      1001,
    );

    const index = await buildCatalogIndex(client);
    type Row = { setlistId: string; songId: string; artist: string; name: string };
    const rows: Row[] = [];
    const seen = new Set<string>(); // dedupe within a leaf

    // Keep only Festival tracks that overlap our catalog. Returns true on a match.
    const add = (leafId: string, artist: string, title: string): boolean => {
      const songId = matchSong(index, artist, title);
      if (!songId) return false;
      const dedupe = `${songId}|${leafId}`;
      if (seen.has(dedupe)) return false;
      seen.add(dedupe);
      rows.push({ setlistId: leafId, songId, artist, name: title });
      return true;
    };

    let catalogMatched = 0;
    for (const t of catalog) if (add(official.id, t.artist, t.title)) catalogMatched++;
    let dailyMatched = 0;
    for (const t of rotation.tracks) if (add(daily.id, t.artist, t.title)) dailyMatched++;

    const CHUNK = 2000;
    for (let i = 0; i < rows.length; i += CHUNK) {
      const slice = rows.slice(i, i + CHUNK);
      await client.query(
        `INSERT INTO "SetlistSong" (id, setlist_id, artist, name, song_id, pack_id, version, created_at, updated_at)
         SELECT 'sls_' || substr(replace(gen_random_uuid()::text,'-',''), 1, 24), u.setlist_id, u.artist, u.name, u.song_id, NULL, 1, now(), now()
           FROM unnest($1::text[], $2::text[], $3::text[], $4::text[]) AS u(setlist_id, artist, name, song_id)`,
        [
          slice.map((r) => r.setlistId),
          slice.map((r) => r.artist),
          slice.map((r) => r.name),
          slice.map((r) => r.songId),
        ],
      );
    }

    await refreshSetlistCounts(client);

    return {
      catalog: catalog.length,
      catalogMatched,
      epicOriginals: catalog.filter((t) => t.isEpicOriginal).length,
      daily: rotation.tracks.length,
      dailyMatched,
      dailyDate: rotation.date,
    };
  } finally {
    client.release();
  }
};
