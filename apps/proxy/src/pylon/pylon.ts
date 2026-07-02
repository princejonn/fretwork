import { Pylon } from "@lindorm/pylon";
import { join } from "path";
import { logger } from "../logger/index.js";
import { amphora } from "./amphora.js";
import { config } from "./config.js";
import { source as proteusSource } from "../proteus/postgres/source.js";
import { source as keyValueSource } from "../proteus/redis/source.js";
import { buildIngestWorker } from "../workers/ingest/workers.js";

export const pylon = new Pylon({
  logger,
  amphora,
  name: config.npm.package.name,
  version: config.npm.package.version,
  environment: config.nodeEnv,
  port: config.server.port,
  routes: join(import.meta.dirname, "..", "routes"),
  proteus: proteusSource,
  // Shared ephemeral (redis) source: backs rate limit and the response cache
  // (useCache). Each feature resolves its source as <feature>.keyValue ?? keyValue.
  keyValue: keyValueSource,
  cache: { enabled: true },
  // The catalog ingest worker (when enabled). Pylon starts it on boot — the first
  // run backfills the whole catalog, then it self-updates every interval — and
  // drains it on stop. Off in dev/test so nothing hits enchor there.
  workers: config.worker.enabled
    ? [
        buildIngestWorker({
          source: proteusSource,
          logger,
          interval: config.worker.interval,
        }),
      ]
    : [],
  // v1 ships as PUBLIC endpoints — no users/auth/sessions. Encrypted cookies and
  // pylon sessions are OFF (kryptos disabled); the user feature returns later as a
  // resource server on the dedicated OIDC IdP (see .tmp/docs users-and-auth-asbuilt).
  rateLimit: {
    enabled: true,
    strategy: "fixed",
    window: "1m",
    max: 60,
    // TODO: tune strategy/window/max for your traffic
  },
  setup: async () => {
    await proteusSource.connect();
    await keyValueSource.connect();
  },
  teardown: async () => {
    // pylon handles proteus/iris disconnect automatically
  },
});
