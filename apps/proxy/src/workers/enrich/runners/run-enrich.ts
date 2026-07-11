import type { PoolClient } from "pg";
import { logger } from "../../../logger/index.js";
import { source } from "../../../proteus/postgres/source.js";
import {
  enrichAppleSongs,
  enrichDeezerArtists,
  enrichDeezerSongs,
  enrichOdesliSongs,
} from "../workers.js";

// Tiny controlled batch to validate enrichment end-to-end against the live APIs + DB.
//   POSTGRES__SYNCHRONIZE=true npx tsx src/workers/enrich/runners/run-enrich.ts

await source.connect();
await source.setup(); // sync the SongLink table + Artist enrichment columns
const N = 5;
const artists = await enrichDeezerArtists(source, logger, N);
const deezer = await enrichDeezerSongs(source, logger, N);
const apple = await enrichAppleSongs(source, logger, N);
// Odesli runs last — it seeds off the Deezer/Apple links the passes above just wrote.
const odesli = await enrichOdesliSongs(source, logger, N, 90);
logger.info("enrichment test batch", { artists, deezer, apple, odesli });

const client = await source.client<PoolClient>();
const links = (
  await client.query(
    `SELECT s.name, l.provider, l.url FROM "song_link" l JOIN "song" s ON s.id = l.song_id
      WHERE l.status = 'matched' AND l.url IS NOT NULL ORDER BY l.enriched_at DESC LIMIT 15`,
  )
).rows;
const imgs = (
  await client.query(
    `SELECT name, artist_image_url FROM "artist"
      WHERE artist_image_url IS NOT NULL ORDER BY enriched_at DESC LIMIT 5`,
  )
).rows;
client.release();
logger.info("sample matched links", { links });
logger.info("sample artist images", { imgs });
process.exit(0);
