import { Conduit, createConduitCacheMiddleware } from "@lindorm/conduit";
import { createFileCacheDriver } from "@lindorm/pylon";

export type FestivalClientOptions = {
  /** Root directory for raw-capture JSON (shared with enchor; namespaced by host). */
  rawDir: string;
  /** When true, replay from disk only — never hit the network. */
  offline?: boolean;
  /**
   * File-cache entry TTL in ms. The Festival feeds are LIVE-updating — the FNFestival mirror stamps a
   * fresh `_metadata.lastUpdated` daily — so unlike the enchor/enrich capture clients (immutable
   * per-key data, cached forever) we must EXPIRE entries, or the on-disk capture freezes and every
   * cycle replays a stale rotation. Callers pass their poll interval, so a capture lives exactly one
   * cycle and each cycle refetches. Omit → no expiry (never refetch).
   */
  maxAge?: number;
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
  maxAge,
}: FestivalClientOptions): Conduit =>
  new Conduit({
    timeout: 30_000,
    retryOptions: { maxAttempts: 5, strategy: "exponential" },
    middleware: [
      createConduitCacheMiddleware({
        driver: createFileCacheDriver(rawDir),
        offline,
        methods: ["GET"],
        maxAge,
        // This is a deliberate raw-capture archive (for offline replay / DB-loss rebuild), not an HTTP
        // cache — so the origin's cache-control never applies. Needed for Epic's spark-tracks, which
        // sends `Cache-Control: no-cache="set-cookie"` (a field-scoped directive: only the set-cookie
        // header is uncacheable, the body IS cacheable) — conduit's cache middleware substring-matches
        // "no-cache" and would otherwise skip the capture write entirely. See lindorm TODO.
        respectCacheControl: false,
      }),
    ],
  });
