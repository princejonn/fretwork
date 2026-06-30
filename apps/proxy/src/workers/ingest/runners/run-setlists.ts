import { logger } from "../../../logger/index.js";
import { source } from "../../../proteus/postgres/source.js";
import { seedLookups } from "../seed-lookups.js";
import { buildSetlists } from "../setlist/build-setlists.js";

// Standalone + idempotent: build the setlist tree + memberships over the already-
// loaded catalog (no song reload). Re-run after a delta ingest or a data-file edit.
//   POSTGRES__SYNCHRONIZE=true npx tsx src/workers/ingest/runners/run-setlists.ts

await source.connect();
await source.setup(); // sync the Setlist/SetlistSong schema changes
await seedLookups(source); // ensure the new SetlistRole values exist
const startedAt = Date.now();
const result = await buildSetlists(source);
logger.info("setlists built", {
  ...result,
  seconds: Math.round((Date.now() - startedAt) / 1000),
});
process.exit(0);
