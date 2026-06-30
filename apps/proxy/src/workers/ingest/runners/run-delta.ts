import { Logger } from "@lindorm/logger";
import { createEnchorClient } from "../enchor/enchor-client.js";
import { ingestConfig } from "../ingest-config.js";
import { createDeltaWorker } from "../workers.js";

// One-off raw-capture delta: `npm run -w @fretwork/proxy scan:delta`.
// (In the live service the same worker runs on its interval instead.)
const { ingest } = ingestConfig;
const logger = new Logger({ level: "info", readable: true });

const client = createEnchorClient({
  baseUrl: ingest.baseUrl,
  rawDir: ingest.rawDir,
  offline: ingest.offline,
  logger,
});

const worker = createDeltaWorker({
  client,
  logger,
  checkpointFile: ingest.checkpointFile,
  perPage: ingest.perPage,
});

await worker.trigger();
await worker.destroy();
