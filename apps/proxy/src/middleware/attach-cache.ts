import { Redis } from "ioredis";
import { config } from "../pylon/config.js";
import type { ServerHttpMiddleware } from "../types/context.js";
import { createRedisResponseCache } from "../utils/response-cache.js";

// One shared Redis connection for the best-effort response cache. Short TTL to
// match the proteus repository cache default — bursts of identical queries
// (pagination, repeated searches) hit the cache; staleness after a load is
// bounded without explicit invalidation. Keyed per page by the handler.
const cache = createRedisResponseCache(new Redis(config.redis.url), {
  prefix: "response:cache:",
  ttlSeconds: 60,
});

/** Mount the response cache on `ctx.cache` for handlers that opt in. */
export const attachCacheMiddleware: ServerHttpMiddleware = async (ctx, next) => {
  ctx.cache = cache;
  await next();
};
