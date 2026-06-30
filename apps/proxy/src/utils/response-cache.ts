import type { Redis } from "ioredis";

/**
 * A small JSON response cache: get-or-recompute keyed by a caller-built string.
 * Generic (not tied to any feature) so any handler can opt in via `ctx.cache`.
 * Callers must put everything that varies the result into the key — for paginated
 * endpoints that includes page/pageSize, so each entry is ONE page, never the
 * whole result set.
 */
export type ResponseCache = {
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T): Promise<void>;
};

/**
 * Redis-backed ResponseCache. Every operation degrades gracefully — a Redis
 * outage yields a cache miss / swallowed write, so the caller just recomputes
 * rather than failing the request.
 */
export const createRedisResponseCache = (
  redis: Redis,
  opts: { prefix: string; ttlSeconds: number },
): ResponseCache => ({
  async get<T>(key: string): Promise<T | null> {
    try {
      const value = await redis.get(opts.prefix + key);
      return value ? (JSON.parse(value) as T) : null;
    } catch {
      return null;
    }
  },
  async set<T>(key: string, value: T): Promise<void> {
    try {
      await redis.set(opts.prefix + key, JSON.stringify(value), "EX", opts.ttlSeconds);
    } catch {
      // non-fatal: caching is best-effort
    }
  },
});
