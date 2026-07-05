import type { Conduit } from "@lindorm/conduit";
import type { ReadableTime } from "@lindorm/date";
import type { ILogger } from "@lindorm/logger";
import type { IProteusSource } from "@lindorm/proteus";
import { LindormWorker } from "@lindorm/worker";
import type { PoolClient } from "pg";
import { createEnchorClient } from "./enchor/enchor-client.js";
import { buildFestival } from "./festival/build-festival.js";
import { createFestivalClient } from "./festival/festival-client.js";
import { ingestConfig } from "./ingest-config.js";
import { loadCharts } from "./loader.js";
import { refreshCounts } from "./refresh-counts.js";
import { type ScanPage, scanByCursor } from "./scan.js";
import { seedLookups } from "./seed-lookups.js";
import { buildSetlists } from "./setlist/build-setlists.js";
import { toChartInput, type ChartInput } from "./transform.js";

export type IngestWorkerDeps = {
  source: IProteusSource;
  /** enchor client (its file-capture middleware also persists raw pages to rawDir). */
  client: Conduit;
  logger: ILogger;
  perPage: number;
  interval: string | number;
  rawDir: string;
  offline: boolean;
  festival: { sparkUrl: string; mirrorUrl: string };
};

/** Re-scan this far before the newest modifiedAt each run, so a mid-run crash can't
 *  silently drop charts right at the boundary. Cheap: an idempotent re-load. */
const UPDATE_LOOKBACK_MS = 60 * 60 * 1000;

/** The loaded catalog IS the checkpoint — no file, no table. Resume the backfill by
 *  the monotonic enchor chart-id, and pull updates by the newest modifiedAt. */
const readCursors = async (
  source: IProteusSource,
): Promise<{ maxChartId: number; maxModified: Date | null }> => {
  const client = await source.client<PoolClient>();
  try {
    const { rows } = await client.query<{
      max_chart_id: number | null;
      max_modified: Date | null;
    }>(
      `SELECT MAX(enchor_chart_id) AS max_chart_id, MAX(modified_at) AS max_modified FROM "Chart"`,
    );
    return {
      maxChartId: rows[0]?.max_chart_id ?? 0,
      maxModified: rows[0]?.max_modified ?? null,
    };
  } finally {
    client.release();
  }
};

/**
 * THE ingest worker — one self-bootstrapping cycle for both the initial catalog load
 * and every incremental update, so deployment is just "start the server and wait."
 *
 * There is no checkpoint file or table: the loaded rows are the durable checkpoint,
 * which survives a container restart. Each run derives two cursors straight from the
 * `Chart` table and does two cheap scans:
 *
 *   1) backfill / brand-new charts → `chartIdAfter = MAX(enchorChartId)`. enchor pages
 *      by ascending chart id, so the highest id we hold is exactly where to continue —
 *      an empty DB starts at 0 (a full backfill), and a restart mid-backfill resumes
 *      with no gaps.
 *   2) updates to existing charts → `modifiedAfter = MAX(modifiedAt) − lookback`. Caught
 *      by modified time (chart ids don't move); skipped on the first run, where it would
 *      just repeat the backfill.
 *
 * Pages stream into `loadCharts(..., { reResolveFromExisting: true })` so each touched
 * song's identity is resolved against its FULL chart set. When the catalog changed, the
 * derived layers (counts, setlists, festival) are rebuilt. Registered in pylon's
 * `workers`, so pylon starts it immediately on boot and drains it on stop.
 */
export const createIngestWorker = (deps: IngestWorkerDeps): LindormWorker =>
  new LindormWorker({
    alias: "enchor-ingest",
    logger: deps.logger,
    interval: deps.interval as ReadableTime | number,
    jitter: "30s",
    callbackTimeout: "6h", // the first full run is long; updates finish in seconds
    callback: async (ctx) => {
      // Idempotent — the fixed lookups (variants, instruments, difficulties, setlist
      // roles/categories) must exist before the first load; a fresh deploy needs
      // nothing but "start the server".
      await seedLookups(deps.source);

      const { maxChartId, maxModified } = await readCursors(deps.source);
      const modifiedAfter = maxModified
        ? new Date(maxModified.getTime() - UPDATE_LOOKBACK_MS).toISOString()
        : null;

      ctx.logger.info("ingest starting", {
        mode: modifiedAfter ? "update" : "backfill",
        fromChartId: maxChartId,
        modifiedAfter,
      });

      const seen = new Set<number>(); // dedupe enchor's boundary dups + the two passes
      let loaded = 0;
      // The first backfill runs for many minutes; without this the run is silent
      // between "starting" and "complete". Log progress against enchor's reported
      // total every few thousand charts so the fill is legible in logs — there's no
      // readiness endpoint (a once-ever signal), this IS the "catalog is filling" one.
      const PROGRESS_EVERY = 5000;
      let nextProgress = PROGRESS_EVERY;
      const loadPage = async (page: ScanPage): Promise<void> => {
        const inputs: ChartInput[] = [];
        for (const row of page.rows) {
          if (seen.has(row.chartId)) continue;
          seen.add(row.chartId);
          const input = toChartInput(row);
          if (input) inputs.push(input);
        }
        if (inputs.length) {
          // Atomic per page: a mid-page crash rolls back, so MAX(enchor_chart_id) stays a
          // gap-free resume cursor (charts commit grouped by song, not in chartId order).
          await deps.source.transaction((tx) =>
            loadCharts(tx, inputs, { reResolveFromExisting: true }),
          );
          loaded += inputs.length;
          if (loaded >= nextProgress) {
            ctx.logger.info("ingest progress", {
              mode: modifiedAfter ? "update" : "backfill",
              loaded,
              found: page.found,
              lastChartId: page.maxChartId,
            });
            nextProgress += PROGRESS_EVERY;
          }
        }
      };

      // 1) Backfill + brand-new charts (resume-correct via the chart-id cursor).
      await scanByCursor({
        client: deps.client,
        perPage: deps.perPage,
        startAfter: maxChartId,
        onPage: loadPage,
      });

      // 2) Updates to existing charts (skipped on the first run).
      if (modifiedAfter) {
        await scanByCursor({
          client: deps.client,
          perPage: deps.perPage,
          baseBody: { modifiedAfter },
          onPage: loadPage,
        });
      }

      // Rebuild the derived layers only when something changed. buildSetlists
      // clean-slates EVERY setlist (festival included), so festival feeds are
      // refreshed + rebuilt in the same pass; if the feeds are unavailable we skip
      // the whole rebuild rather than wipe festival.
      if (loaded > 0) {
        await refreshCounts(deps.source);
        try {
          const festivalClient = createFestivalClient({
            rawDir: deps.rawDir,
            offline: deps.offline,
          });
          await festivalClient.get(deps.festival.sparkUrl);
          await festivalClient.get(deps.festival.mirrorUrl);
          // One transaction: buildSetlists clean-slates ALL setlists (festival included),
          // so if the rebuild or buildFestival throws, roll back to the prior setlists
          // instead of serving a wiped layer. The feed fetches above stay outside the tx.
          await deps.source.transaction(async (tx) => {
            await buildSetlists(tx);
            await buildFestival(tx, { rawDir: deps.rawDir, ...deps.festival });
          });
        } catch (error) {
          ctx.logger.warn("setlist/festival rebuild skipped this cycle", { error });
        }
      }

      ctx.logger.info("ingest complete", {
        mode: modifiedAfter ? "update" : "backfill",
        loaded,
      });
    },
  });

/**
 * Build the ingest worker from `ingestConfig` (enchor client + rawDir/perPage/etc.),
 * given the live proteus source + logger + interval. Used by the pylon lifecycle
 * (registered in `workers`) and by the manual one-shot runner.
 */
export const buildIngestWorker = (params: {
  source: IProteusSource;
  logger: ILogger;
  interval: string | number;
}): LindormWorker => {
  const { ingest, festival } = ingestConfig;
  const client = createEnchorClient({
    baseUrl: ingest.baseUrl,
    rawDir: ingest.rawDir,
    offline: ingest.offline,
    logger: params.logger,
  });
  return createIngestWorker({
    source: params.source,
    client,
    logger: params.logger,
    perPage: ingest.perPage,
    interval: params.interval,
    rawDir: ingest.rawDir,
    offline: ingest.offline,
    festival: { sparkUrl: festival.sparkUrl, mirrorUrl: festival.mirrorUrl },
  });
};
