import { ms, type ReadableTime } from "@lindorm/date";
import type { ILogger } from "@lindorm/logger";
import type { IProteusSource } from "@lindorm/proteus";
import { LindormWorker } from "@lindorm/worker";
import { config } from "../../../pylon/config.js";
import { ingestConfig } from "../ingest-config.js";
import { buildFestivalCatalog, buildFestivalDaily } from "./build-festival.js";
import { createFestivalClient } from "./festival-client.js";

type Common = {
  source: IProteusSource;
  logger: ILogger;
  rawDir: string;
  offline: boolean;
  interval: string | number;
};

/** Worker 1 — the append-only full `fortnite-festival` list. Fetches the Epic spark-tracks feed
 *  (captured to rawDir), then adds any newly-matchable Festival songs; never removes. */
const createCatalogWorker = ({
  source,
  logger,
  rawDir,
  offline,
  interval,
  sparkUrl,
}: Common & { sparkUrl: string }): LindormWorker =>
  new LindormWorker({
    alias: "festival-catalog",
    logger,
    interval: interval as never,
    jitter: "30s",
    callbackTimeout: "1h",
    callback: async (ctx) => {
      ctx.logger.info("festival catalog cycle starting", { interval, offline });
      // Cache a Festival capture for exactly one poll cycle so each cycle refetches the live feed
      // (the daily rotation changes daily) instead of replaying a frozen capture.
      const client = createFestivalClient({
        rawDir,
        offline,
        maxAge: typeof interval === "string" ? ms(interval as ReadableTime) : interval,
      });
      if (!offline) {
        await client.get(sparkUrl); // refresh the capture
        ctx.logger.debug("festival catalog: spark-tracks feed fetched", { sparkUrl });
      }
      const result = await source.transaction((tx) =>
        buildFestivalCatalog(tx, { rawDir, sparkUrl }),
      );
      // `matched` = total Festival songs overlapping our catalog; `added` = new matches this run.
      ctx.logger.info("festival catalog cycle complete", result);
    },
  });

/** Worker 2 — the rotating `fortnite-festival-daily` list. Fetches the FNFestival mirror feed
 *  (captured to rawDir), then rebuilds the list ONLY when the matched rotation set changed. */
const createDailyWorker = ({
  source,
  logger,
  rawDir,
  offline,
  interval,
  mirrorUrl,
}: Common & { mirrorUrl: string }): LindormWorker =>
  new LindormWorker({
    alias: "festival-daily",
    logger,
    interval: interval as never,
    jitter: "30s",
    callbackTimeout: "1h",
    callback: async (ctx) => {
      ctx.logger.info("festival daily cycle starting", { interval, offline });
      // Cache a Festival capture for exactly one poll cycle so each cycle refetches the live feed
      // (the daily rotation changes daily) instead of replaying a frozen capture.
      const client = createFestivalClient({
        rawDir,
        offline,
        maxAge: typeof interval === "string" ? ms(interval as ReadableTime) : interval,
      });
      if (!offline) {
        await client.get(mirrorUrl); // refresh the capture
        ctx.logger.debug("festival daily: rotation feed fetched", { mirrorUrl });
      }
      const result = await source.transaction((tx) =>
        buildFestivalDaily(tx, { rawDir, mirrorUrl }),
      );
      ctx.logger.info(
        result.changed
          ? "festival daily rotation updated"
          : "festival daily rotation unchanged (no writes)",
        result,
      );
    },
  });

/**
 * The enabled Fortnite Festival workers, for `pylon.workers`. Each is self-gated by
 * `config.festival.<catalog|daily>.enabled`. Feed URLs + rawDir/offline come from `ingestConfig`
 * (the standalone ingest data-source config); the enable/interval come from the pylon config.
 */
export const buildFestivalWorkers = (
  source: IProteusSource,
  logger: ILogger,
): LindormWorker[] => {
  const { ingest, festival } = ingestConfig;
  const { catalog, daily } = config.festival;
  const common = { source, logger, rawDir: ingest.rawDir, offline: ingest.offline };
  const workers: LindormWorker[] = [];
  if (catalog.enabled)
    workers.push(
      createCatalogWorker({
        ...common,
        interval: catalog.interval,
        sparkUrl: festival.sparkUrl,
      }),
    );
  if (daily.enabled)
    workers.push(
      createDailyWorker({
        ...common,
        interval: daily.interval,
        mirrorUrl: festival.mirrorUrl,
      }),
    );
  return workers;
};
