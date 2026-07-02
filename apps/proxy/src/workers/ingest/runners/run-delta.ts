import { Logger } from "@lindorm/logger";
import { source } from "../../../proteus/postgres/source.js";
import { buildIngestWorker } from "../workers.js";

// Manually run ONE ingest cycle — the same worker pylon runs on its interval. With
// an empty checkpoint the first run backfills the whole catalog; later runs pull the
// `modifiedAfter` delta. Normally you just start the server (WORKER__ENABLED=true)
// and let it run; this is for one-off/local triggering. Needs a synced DB:
//   POSTGRES__SYNCHRONIZE=true npx tsx src/workers/ingest/runners/run-delta.ts
const logger = new Logger({ level: "info", readable: true });

await source.connect();
await source.setup();

const worker = buildIngestWorker({ source, logger, interval: "15m" });
await worker.trigger();
await worker.destroy();

await source.disconnect();
process.exit(0);
