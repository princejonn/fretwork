import { Pylon, type CorsOptions } from "@lindorm/pylon";
import { join } from "path";
import { logger } from "../logger/index.js";
import { amphora } from "./amphora.js";
import { config } from "./config.js";
import { source as proteusSource } from "../proteus/postgres/source.js";
import { source as keyValueSource } from "../proteus/redis/source.js";
import { buildEnrichWorkers } from "../workers/enrich/workers.js";
import { buildFestivalWorkers } from "../workers/ingest/festival/festival-workers.js";
import { buildIngestWorker } from "../workers/ingest/workers.js";

// Config-driven CORS: disabled → no headers (prod is same-origin behind Caddy); enabled → allow the
// configured origins for the public read surface (GET + the POST /search). v1 is cookieless, so no
// credentials. `allowOrigins` is "*" or a comma-separated allowlist.
const cors: CorsOptions | undefined = config.cors.enabled
  ? {
      allowOrigins:
        config.cors.allowOrigins === "*"
          ? "*"
          : config.cors.allowOrigins
              .split(",")
              .map((origin) => origin.trim())
              .filter(Boolean),
      allowMethods: ["GET", "POST"],
      // "*" — v1 is cookieless (no credentials), so any request header is safe to allow, and conduit
      // sends `x-user-agent-*` client-telemetry headers that would otherwise fail the preflight.
      allowHeaders: "*",
      maxAge: "1h",
    }
  : undefined;

// Response cache + rate limit run in production only; dev/test serve fresh + unthrottled.
const isProduction = config.nodeEnv === "production";

export const pylon = new Pylon({
  logger,
  amphora,
  cors,
  name: config.npm.package.name,
  version: config.npm.package.version,
  environment: config.nodeEnv,
  port: config.server.port,
  routes: join(import.meta.dirname, "..", "routes"),
  proteus: proteusSource,
  // Shared ephemeral (redis) source: backs rate limit and the response cache
  // (useCache). Each feature resolves its source as <feature>.keyValue ?? keyValue.
  keyValue: keyValueSource,
  // Response cache — production only. Outside prod pylon's `useCache` no-ops (X-Pylon-Cache: DISABLED)
  // instead of throwing, so a long TTL never masks a handler/data change in dev. Routes use plain
  // `useCache(ttl, scope)` — the old per-route `prodCache` skip wrapper is gone.
  cache: { enabled: isProduction },
  // The catalog ingest worker (when enabled). Pylon starts it on boot — the first
  // run backfills the whole catalog, then it self-updates every interval — and
  // drains it on stop. Off in dev/test so nothing hits enchor there.
  workers: [
    ...(config.worker.enabled
      ? [
          buildIngestWorker({
            source: proteusSource,
            logger,
            interval: config.worker.interval,
          }),
        ]
      : []),
    // Enrichment workers (Deezer + Apple) — each self-gated by config.enrichment.<provider>.enabled.
    ...buildEnrichWorkers(proteusSource, logger),
    // Fortnite Festival workers — each self-gated by config.festival.<catalog|daily>.enabled.
    ...buildFestivalWorkers(proteusSource, logger),
  ],
  // /health is the container's LIVENESS probe (restart signal), not readiness: a DB
  // blip must not restart the app — restarting can't fix Postgres, it only thrashes.
  // null disables pylon's default DB-ping callback so /health is a pure 204 while the
  // process is alive. The one-time "catalog populated" signal lives in the worker logs.
  callbacks: { health: null },
  // v1 ships as PUBLIC endpoints — no users/auth/sessions. Encrypted cookies and
  // pylon sessions are OFF (kryptos disabled); the user feature returns later as a
  // resource server on the dedicated OIDC IdP (see .tmp/docs users-and-auth-asbuilt).
  rateLimit: {
    // Production only — dev/test aren't throttled (pylon skips the middleware entirely when off).
    enabled: isProduction,
    // Sliding window — smooth, no 2x burst at the window boundary. (This 500'd earlier on
    // the redis source via a timestamps[] deserialization bug in @lindorm/pylon, fixed
    // upstream 2026-07-03.)
    strategy: "sliding",
    // ~300 requests/minute per IP: headroom for the interactive client (search-as-you-type,
    // pagination, detail views, download-link fetches) while still bounding abuse.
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
