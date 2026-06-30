import { describe, expect, it, vi } from "vitest";
import { createRedisResponseCache } from "./response-cache.js";

const fakeRedis = () => {
  const store = new Map<string, string>();
  return {
    store,
    get: vi.fn(async (k: string) => store.get(k) ?? null),
    set: vi.fn(async (k: string, v: string) => {
      store.set(k, v);
      return "OK";
    }),
  };
};

describe("createRedisResponseCache", () => {
  it("round-trips a JSON value under the prefix with the TTL", async () => {
    const redis = fakeRedis();
    const cache = createRedisResponseCache(redis as never, {
      prefix: "p:",
      ttlSeconds: 60,
    });

    expect(await cache.get("k")).toBeNull();
    await cache.set("k", { a: 1 });

    expect(redis.set).toHaveBeenCalledWith("p:k", JSON.stringify({ a: 1 }), "EX", 60);
    expect(await cache.get<{ a: number }>("k")).toEqual({ a: 1 });
  });

  it("degrades to a miss / no-op when redis throws (best-effort)", async () => {
    const redis = {
      get: vi.fn(async () => {
        throw new Error("redis down");
      }),
      set: vi.fn(async () => {
        throw new Error("redis down");
      }),
    };
    const cache = createRedisResponseCache(redis as never, {
      prefix: "p:",
      ttlSeconds: 60,
    });

    expect(await cache.get("k")).toBeNull();
    await expect(cache.set("k", { a: 1 })).resolves.toBeUndefined();
  });

  it("returns null on corrupt cached JSON instead of throwing", async () => {
    const redis = { get: vi.fn(async () => "{not json"), set: vi.fn() };
    const cache = createRedisResponseCache(redis as never, {
      prefix: "p:",
      ttlSeconds: 60,
    });
    expect(await cache.get("k")).toBeNull();
  });
});
