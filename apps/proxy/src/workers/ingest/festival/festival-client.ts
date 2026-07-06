import { Conduit, createConduitCacheMiddleware } from "@lindorm/conduit";
import { createFileCacheDriver } from "@lindorm/pylon";

export type FestivalClientOptions = {
  /** Root directory for raw-capture JSON (shared with enchor; namespaced by host). */
  rawDir: string;
  /** When true, replay from disk only — never hit the network. */
  offline?: boolean;
};

/**
 * conduit client for the Fortnite Festival feeds — the first-party Epic
 * `spark-tracks` catalog and the FNFestival community mirror (which we read to
 * derive the daily free rotation). Unlike the enchor client there's no baseURL:
 * the two feeds live on different hosts, so callers pass absolute URLs (conduit
 * resolves an absolute url regardless of baseURL). Every request is captured to /
 * replayed from disk via the same file-capture middleware ingest uses for enchor,
 * so the offline analyze/load passes never re-hit the network.
 */
export const createFestivalClient = ({
  rawDir,
  offline,
}: FestivalClientOptions): Conduit =>
  new Conduit({
    timeout: 30_000,
    retryOptions: { maxAttempts: 5, strategy: "exponential" },
    middleware: [
      createConduitCacheMiddleware({
        driver: createFileCacheDriver(rawDir),
        offline,
        methods: ["GET"],
      }),
    ],
  });
