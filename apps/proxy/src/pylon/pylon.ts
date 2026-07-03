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
  // /health is the container's LIVENESS probe (restart signal), not readiness: a DB
  // blip must not restart the app — restarting can't fix Postgres, it only thrashes.
  // null disables pylon's default DB-ping callback so /health is a pure 204 while the
  // process is alive. The one-time "catalog populated" signal lives in the worker logs.
  callbacks: { health: null },
  // v1 ships as PUBLIC endpoints — no users/auth/sessions. Encrypted cookies and
  // pylon sessions are OFF (kryptos disabled); the user feature returns later as a
  // resource server on the dedicated OIDC IdP (see .tmp/docs users-and-auth-asbuilt).
  rateLimit: {
    enabled: true,
    // token-bucket, NOT sliding: sliding's timestamps[] round-trips through the redis
    // keyValue source as strings, and its strategy calls .getTime() on them → throws
    // (every non-skipped request 500s). token-bucket is scalar-only (redis-safe, like
    // fixed) and still avoids fixed's 2x burst at the window boundary.
    strategy: "token-bucket",
    // capacity 300, refills 300 per 1m ⇒ burst up to 300 then ~5 req/s sustained per IP:
    // headroom for the interactive client (search-as-you-type, pagination, detail views,
    // download-link fetches) while still bounding abuse.
    window: "1m",
    max: 300,
    skip: (ctx) => ctx.path === "/health", // never let liveness probes eat the budget
    // Keys per client IP (ctx.request.ip). pylon trusts X-Forwarded-For (proxy:true
    // default), correct behind Caddy (our one trusted proxy hop). If ever exposed
    // without a trusted proxy in front, set `proxy: false` so a spoofed X-Forwarded-For
    // can't forge the rate-limit key.
  },
  setup: async () => {
    await proteusSource.connect();
    await keyValueSource.connect();
  },
  teardown: async () => {
    // pylon handles proteus/iris disconnect automatically
  },
});
