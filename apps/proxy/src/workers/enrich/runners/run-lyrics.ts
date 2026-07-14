import type { PoolClient } from "pg";
import { logger } from "../../../logger/index.js";
import { source } from "../../../proteus/postgres/source.js";
import type { LyricsOrder } from "../workers.js";
import { enrichLyrics } from "../workers.js";

// Coverage probe: run the LRCLIB worker over a controlled batch of lyric-less songs and report the
// REAL hit rate before we commit to building the client-side chart injector.
//   POSTGRES__SYNCHRONIZE=true npx tsx src/workers/enrich/runners/run-lyrics.ts [batchSize] [order]
//
// `order` is the thing to get right. `random` samples the lyric-less population uniformly → the
// honest CATALOG-WIDE hit rate. `priority` is what the worker actually does in production (setlist +
// popularity first) → what a user would experience early on. They answer different questions; run
// both.
//
// The other split that matters: LRCLIB is keyed on commercial releases, and our catalog is full of
// customs, covers and game music. We proxy "is this a real commercial track" with "does it already
// have a matched Apple/Deezer link" — a signal we already hold — so the two populations are measured,
// not guessed.

const N = Number(process.argv[2] ?? 300);
const ORDER = (process.argv[3] ?? "random") as LyricsOrder;

await source.connect();
await source.setup(); // creates the song_lyrics table

const before = Date.now();
const result = await enrichLyrics(source, logger, N, 90, ORDER);
logger.info("lyrics probe batch", {
  order: ORDER,
  ...result,
  seconds: Math.round((Date.now() - before) / 1000),
});

const client = await source.client<PoolClient>();

const coverage = (
  await client.query(
    `SELECT l.status,
            l.source,
            COUNT(*)::int                                                        AS songs,
            COUNT(*) FILTER (WHERE l.synced_lyrics IS NOT NULL)::int             AS synced,
            COUNT(*) FILTER (WHERE l.synced_lyrics IS NULL
                               AND l.plain_lyrics IS NOT NULL)::int              AS plain_only,
            COUNT(*) FILTER (WHERE l.instrumental)::int                          AS instrumental
       FROM "song_lyrics" l
      GROUP BY l.status, l.source
      ORDER BY songs DESC`,
  )
).rows;

// Mainstream (has a commercial streaming match) vs long-tail (none) — the number that decides
// whether the injector is worth building.
const split = (
  await client.query(
    `WITH probed AS (
       SELECT l.song_id,
              (l.status = 'matched' AND l.synced_lyrics IS NOT NULL
                                    AND NOT l.instrumental) AS injectable,
              EXISTS (SELECT 1 FROM "song_link" sl
                       WHERE sl.song_id = l.song_id
                         AND sl.provider IN ('appleMusic', 'deezer')
                         AND sl.status = 'matched')          AS commercial
         FROM "song_lyrics" l
     )
     SELECT CASE WHEN commercial THEN 'mainstream (on Apple/Deezer)'
                 ELSE 'long-tail (custom/cover/game)' END          AS population,
            COUNT(*)::int                                          AS probed,
            COUNT(*) FILTER (WHERE injectable)::int                AS with_synced_lyrics,
            ROUND(100.0 * COUNT(*) FILTER (WHERE injectable) / NULLIF(COUNT(*), 0), 1) AS hit_rate_pct
       FROM probed
      GROUP BY commercial
      ORDER BY commercial DESC`,
  )
).rows;

// The addressable set this feature would serve, for scale.
const addressable = (
  await client.query(
    `SELECT COUNT(DISTINCT s.id)::int AS songs_with_a_lyricless_chart
       FROM "song" s
       JOIN "chart" c ON c.song_id = s.id
      WHERE s.chart_count > 0 AND c.has_lyrics = false`,
  )
).rows[0];

const samples = (
  await client.query(
    `SELECT s.artist_credit, s.name, l.matched_artist, l.matched_title, l.source
       FROM "song_lyrics" l JOIN "song" s ON s.id = l.song_id
      WHERE l.status = 'matched' AND l.synced_lyrics IS NOT NULL
      ORDER BY l.enriched_at DESC LIMIT 10`,
  )
).rows;

client.release();

logger.info("coverage by status/source", { coverage });
logger.info("HIT RATE — mainstream vs long-tail", { split });
logger.info("addressable set", { addressable });
logger.info("sample matches (verify these are not false positives)", { samples });
process.exit(0);
