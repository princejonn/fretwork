import { Conduit } from "@lindorm/conduit";
import { createFileCaptureMiddleware } from "./conduit-file-capture-middleware.js";

export type EnchorClientOptions = {
  /** Base URL for the enchor API, e.g. https://api.enchor.us */
  baseUrl: string;
  /** Root directory for raw-capture JSON. */
  rawDir: string;
  /** When true, replay from disk only — never hit the network. */
  offline?: boolean;
};

/**
 * conduit client for `api.enchor.us`. Every request is captured to / replayed
 * from disk via the file-capture middleware (raw-capture phase, see ingest
 * design). Transport retry/backoff is conduit's built-in `retryOptions`; the
 * scan worker layers concurrency + a circuit breaker on top.
 */
export const createEnchorClient = ({
  baseUrl,
  rawDir,
  offline,
}: EnchorClientOptions): Conduit =>
  new Conduit({
    baseURL: baseUrl,
    timeout: 30_000,
    retryOptions: { maxAttempts: 5, strategy: "exponential" },
    middleware: [createFileCaptureMiddleware({ dir: rawDir, offline })],
  });
