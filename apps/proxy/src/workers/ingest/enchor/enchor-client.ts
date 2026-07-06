import {
  Conduit,
  createConduitCacheMiddleware,
  createConduitCircuitBreakerMiddleware,
} from "@lindorm/conduit";
import type { ILogger } from "@lindorm/logger";
import { createFileCacheDriver } from "@lindorm/pylon";

export type EnchorClientOptions = {
  /** Base URL for the enchor API, e.g. https://api.enchor.us */
  baseUrl: string;
  /** Root directory for raw-capture JSON. */
  rawDir: string;
  /** When true, replay from disk only — never hit the network. */
  offline?: boolean;
  /** Optional logger; the circuit breaker logs open/close transitions through it. */
  logger?: ILogger;
};

/**
 * conduit client for `api.enchor.us`. Every request is captured to / replayed
 * from disk via the file-capture middleware (raw-capture phase). Transport
 * retry/backoff is conduit's built-in `retryOptions`; a circuit breaker trips on
 * enchor's sustained 503-under-load behaviour. The scanner pages sequentially
 * (the `chartIdAfter` cursor is inherently serial), so concurrency stays at 1 —
 * well under the ≤3 ceiling.
 */
export const createEnchorClient = ({
  baseUrl,
  rawDir,
  offline,
  logger,
}: EnchorClientOptions): Conduit =>
  new Conduit({
    baseURL: baseUrl,
    timeout: 30_000,
    retryOptions: { maxAttempts: 5, strategy: "exponential" },
    middleware: [
      // Cache first: a disk hit short-circuits before the breaker and network.
      createConduitCacheMiddleware({
        driver: createFileCacheDriver(rawDir),
        offline,
        methods: ["POST"],
      }),
      createConduitCircuitBreakerMiddleware({ threshold: 5, window: 60_000 }, logger),
    ],
  });
