import { logger } from "../../../logger/index.js";
import { source } from "../../../proteus/postgres/source.js";
import { refreshChartFacets } from "../refresh-chart-facets.js";
import { refreshCounts } from "../refresh-counts.js";

// Recompute the denormalized counts + representative artist/genre art + per-chart browse facets over
// the current catalog (no reload). Run with POSTGRES__SYNCHRONIZE=true to also add any new columns.
//   POSTGRES__SYNCHRONIZE=true npx tsx src/workers/ingest/runners/run-refresh.ts

await source.connect();
await source.setup();
await refreshCounts(source);
await refreshChartFacets(source);
logger.info("counts + representative art + chart facets refreshed");
process.exit(0);
