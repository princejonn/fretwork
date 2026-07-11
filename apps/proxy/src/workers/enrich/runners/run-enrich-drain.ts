import type { PoolClient } from "pg";
import { logger } from "../../../logger/index.js";
import { source } from "../../../proteus/postgres/source.js";
import {
  enrichAppleSongs,
  enrichDeezerArtists,
  enrichDeezerSongs,
  enrichOdesliSongs,
} from "../workers.js";

/**
 * Full re-enrichment drain — one continuous pass over the whole catalogue instead of the pylon
 * worker's batch-per-tick. The conduit cache middleware replays every on-disk capture as a HIT, and
 * the workers throttle ONLY on a live MISS, so a catalogue already captured to `data/raw` rebuilds
 * its SongLink + artist-image layer at full speed. Run offline to replay captures ONLY — an
 * uncaptured song's MISS throws → an `error` row we drop at the end, leaving it re-enrichable live:
 *   ENRICHMENT__OFFLINE=true POSTGRES__SYNCHRONIZE=true \
 *     npx tsx --env-file=.env src/workers/enrich/runners/run-enrich-drain.ts
 * Omit ENRICHMENT__OFFLINE to also live-fetch (throttled) the uncaptured tail.
 */
const BATCH = 200_000; // one pass covers the whole fresh catalogue

await source.connect();
await source.setup();

logger.info(
  "enrichment drain: replaying captures (HITs full-speed, live MISSes throttle)",
);
const artists = await enrichDeezerArtists(source, logger, BATCH);
const deezer = await enrichDeezerSongs(source, logger, BATCH);
const apple = await enrichAppleSongs(source, logger, BATCH);
// Odesli seeds off the Deezer/Apple links written above; it returns a richer result.
const odesli = (await enrichOdesliSongs(source, logger, BATCH, 90)).songs;

const client = await source.client<PoolClient>();
// An uncaptured song's offline MISS wrote an `error` row — drop those so the song returns to
// "no link" (re-enrichable live later); the real matched / no_match rows from captures stay.
const cleaned = await client.query(`DELETE FROM "song_link" WHERE status = 'error'`);
const byProvider = (
  await client.query<{ provider: string; matched: string; total: string }>(
    `SELECT provider, count(*) FILTER (WHERE status = 'matched') matched, count(*) total
       FROM "song_link" GROUP BY provider ORDER BY provider`,
  )
).rows;
const images = (
  await client.query(`SELECT count(*) n FROM "artist" WHERE artist_image_url IS NOT NULL`)
).rows[0];
client.release();

logger.info("drain complete", {
  artists,
  deezer,
  apple,
  odesli,
  droppedErrorRows: cleaned.rowCount,
});
logger.info("SongLink by provider", { byProvider });
logger.info("artist images", { images });
process.exit(0);
