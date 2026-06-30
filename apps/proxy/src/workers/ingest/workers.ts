import type { Conduit } from "@lindorm/conduit";
import type { ILogger } from "@lindorm/logger";
import { LindormWorker } from "@lindorm/worker";
import { readCheckpoint, writeCheckpoint } from "./checkpoint.js";
import { scanByCursor } from "./scan.js";

export type IngestWorkerDeps = {
  client: Conduit;
  logger: ILogger;
  checkpointFile: string;
  perPage: number;
};

/**
 * Full backfill: page from the checkpoint cursor to the end of the catalog.
 * A one-off — created but never `start()`ed; run once via `worker.trigger()`.
 * The checkpoint advances per page, so a crash resumes where it stopped.
 */
export const createBackfillWorker = ({
  client,
  logger,
  checkpointFile,
  perPage,
}: IngestWorkerDeps): LindormWorker =>
  new LindormWorker({
    alias: "enchor-backfill",
    logger,
    interval: "24h", // unused: triggered manually, never started on the interval
    callback: async (ctx) => {
      const checkpoint = await readCheckpoint(checkpointFile);
      ctx.logger.info("backfill starting", { fromChartId: checkpoint.lastChartIdAfter });

      const result = await scanByCursor({
        client,
        perPage,
        startAfter: checkpoint.lastChartIdAfter,
        onPage: async (page) => {
          await writeCheckpoint(checkpointFile, {
            ...checkpoint,
            lastChartIdAfter: page.maxChartId,
            lastRunAt: new Date().toISOString(),
            stats: { found: page.found },
          });
        },
      });

      ctx.logger.info("backfill complete", { ...result });
    },
  });

/**
 * Daily delta: page `modifiedAfter` the last run. Meant to run on the interval
 * with the live service. Requires a baseline from the backfill (`lastRunAt`).
 * Interval is fixed at 24h for now — made configurable when wired into the
 * service lifecycle (in the raw-capture scripts it's triggered once, unused).
 */
export const createDeltaWorker = ({
  client,
  logger,
  checkpointFile,
  perPage,
}: IngestWorkerDeps): LindormWorker =>
  new LindormWorker({
    alias: "enchor-delta",
    logger,
    interval: "24h",
    jitter: "5m",
    callback: async (ctx) => {
      const checkpoint = await readCheckpoint(checkpointFile);
      const modifiedAfter = checkpoint.lastModifiedAfter ?? checkpoint.lastRunAt;
      if (!modifiedAfter) {
        ctx.logger.warn("delta skipped — no baseline yet, run the backfill first");
        return;
      }

      const runAt = new Date().toISOString();
      const result = await scanByCursor({ client, perPage, baseBody: { modifiedAfter } });

      await writeCheckpoint(checkpointFile, {
        ...checkpoint,
        lastModifiedAfter: runAt,
        lastRunAt: runAt,
        stats: { delta: result },
      });

      ctx.logger.info("delta complete", { modifiedAfter, ...result });
    },
  });
