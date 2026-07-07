import type { ReadableTime } from "@lindorm/date";
import { useCache } from "@lindorm/pylon";
import { config } from "./config.js";

/**
 * `useCache`, gated to production. In dev/test the `skip` bypasses the response cache (emitting
 * `X-Pylon-Cache: BYPASS`) so a long TTL never masks a handler/data change — while the cache source
 * stays wired (disabling it would make `useCache` throw `cache_not_configured`). Prod caches normally.
 */
export const prodCache = (ttl: ReadableTime | number, scope: "public" | "private") =>
  useCache(ttl, scope, { skip: () => config.nodeEnv !== "production" });
