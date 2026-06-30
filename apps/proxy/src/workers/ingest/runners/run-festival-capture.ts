import { Logger } from "@lindorm/logger";
import { createFestivalClient } from "../festival/festival-client.js";
import { ingestConfig } from "../ingest-config.js";

// One-off raw-capture of the Festival feeds → data/raw/<host>/… so the offline
// analyze/load passes work without re-hitting Epic or GitHub. Re-run to refresh.
//   npx tsx src/workers/ingest/runners/run-festival-capture.ts
const { ingest, festival } = ingestConfig;
const logger = new Logger({ level: "info", readable: true });

const client = createFestivalClient({ rawDir: ingest.rawDir, offline: ingest.offline });

for (const [label, url] of [
  ["spark-tracks", festival.sparkUrl],
  ["mirror", festival.mirrorUrl],
] as const) {
  const res = await client.get<unknown>(url);
  const body = res.data;
  const entries = body && typeof body === "object" ? Object.keys(body).length : 0;
  logger.info("festival feed captured", { label, status: res.status, entries });
}
