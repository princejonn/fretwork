import { readFile } from "node:fs/promises";
import type { PoolClient } from "pg";
import { logger } from "../../../logger/index.js";
import { source } from "../../../proteus/postgres/source.js";
import { enrichLyrics } from "../workers.js";

// Enrich lyrics for a SPECIFIC set of songs, identified by the contentKeys of a user's installed charts.
// The normal worker walks the whole catalog popularity-first, so one user's library would sit behind
// ~35k other songs. This targets exactly the charts that user can actually have fixed.
//
//   npx tsx src/workers/enrich/runners/run-lyrics-for-songs.ts <contentKeys.txt>
//
// <contentKeys.txt> = one contentKey per line (the desktop scanner's key for each lyric-less chart).

const keys = (await readFile(process.argv[2], "utf8"))
  .split("\n")
  .map((k) => k.trim())
  .filter(Boolean);

await source.connect();
const client = await source.client<PoolClient>();

const { rows } = await client.query<{ song_id: string }>(
  `SELECT DISTINCT c.song_id FROM "chart" c WHERE c.content_key = ANY($1)`,
  [keys],
);
client.release();

const songIds = rows.map((r) => r.song_id);
logger.info("targeting installed lyric-less charts", {
  contentKeys: keys.length,
  songs: songIds.length,
});

const started = Date.now();
const result = await enrichLyrics(
  source,
  logger,
  songIds.length,
  90,
  "priority",
  songIds,
);
logger.info("targeted lyrics enrichment done", {
  ...result,
  minutes: Math.round((Date.now() - started) / 60_000),
});
process.exit(0);
