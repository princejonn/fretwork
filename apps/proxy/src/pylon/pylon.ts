import { Pylon } from "@lindorm/pylon";
import { join } from "path";
import { logger } from "../logger/index.js";
import { amphora } from "./amphora.js";
import { config } from "./config.js";
import { source as proteusSource } from "../proteus/postgres/source.js";
import { source as keyValueSource } from "../proteus/redis/source.js";

export const pylon = new Pylon({
  logger,
  amphora,
  name: config.npm.package.name,
  version: config.npm.package.version,
  environment: config.nodeEnv,
  port: config.server.port,
  routes: join(import.meta.dirname, "..", "routes"),
  proteus: proteusSource,
  // Shared ephemeral (redis) source: backs session, rate limit, and the response
  // cache (useCache). Each feature resolves its source as <feature>.keyValue ?? keyValue.
  keyValue: keyValueSource,
  cache: { enabled: true },
  kryptos: { enabled: true },
  session: {
    enabled: true,
    name: "sid",
    encrypted: true,
    httpOnly: true,
    sameSite: "lax",
    secure: false, // TODO: flip to true in production (behind HTTPS)
    expiry: "7d",
  },
  // Auth is our own multi-provider OAuth flow (src/features/auth + src/routes/auth),
  // not pylon's built-in single-provider OIDC router — so no `auth` block here.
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
