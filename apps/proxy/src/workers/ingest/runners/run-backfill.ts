import { Logger } from "@lindorm/logger";
import { createEnchorClient } from "../enchor/enchor-client.js";
import { ingestConfig } from "../ingest-config.js";
import { createBackfillWorker } from "../workers.js";

// One-off raw-capture backfill: `npm run -w @fretwork/proxy scan:backfill`.
const { ingest } = ingestConfig;
const logger = new Logger({ level: "info", readable: true });

const client = createEnchorClient({
  baseUrl: ingest.baseUrl,
  rawDir: ingest.rawDir,
  offline: ingest.offline,
  logger,
});

const worker = createBackfillWorker({
  client,
  logger,
  checkpointFile: ingest.checkpointFile,
  perPage: ingest.perPage,
});

await worker.trigger();
await worker.destroy();
