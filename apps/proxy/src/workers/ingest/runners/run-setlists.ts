import { logger } from "../../../logger/index.js";
import { source } from "../../../proteus/postgres/source.js";
import { buildFestivalCatalog, buildFestivalDaily } from "../festival/build-festival.js";
import { ingestConfig } from "../ingest-config.js";
import { seedLookups } from "../seed-lookups.js";
import { buildSetlists } from "../setlist/build-setlists.js";

// Standalone + idempotent: build the setlist tree + memberships over the already-
// loaded catalog (no song reload). Re-run after a delta ingest or a data-file edit.
// buildSetlists clean-slates the NON-festival layer; the two Festival lists build via their
// own functions (catalog = append-only, daily = diff-rebuild), reading the captured feeds —
// run run-festival-capture first.
//   POSTGRES__SYNCHRONIZE=true npx tsx src/workers/ingest/runners/run-setlists.ts

await source.connect();
await source.setup(); // sync the Setlist/SetlistSong schema changes
await seedLookups(source); // ensure the new SetlistRole values exist
const startedAt = Date.now();
const { ingest, festival } = ingestConfig;
// One transaction so the rebuild is atomic (mirrors the workers).
const { result, catalogResult, dailyResult } = await source.transaction(async (tx) => ({
  result: await buildSetlists(tx),
  catalogResult: await buildFestivalCatalog(tx, {
    rawDir: ingest.rawDir,
    sparkUrl: festival.sparkUrl,
  }),
  dailyResult: await buildFestivalDaily(tx, {
    rawDir: ingest.rawDir,
    mirrorUrl: festival.mirrorUrl,
  }),
}));
logger.info("setlists built", {
  ...result,
  seconds: Math.round((Date.now() - startedAt) / 1000),
});
logger.info("festival catalog list built", catalogResult);
logger.info("festival daily rotation built", dailyResult);

process.exit(0);
