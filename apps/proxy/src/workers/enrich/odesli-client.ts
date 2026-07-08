import { Conduit, createConduitCacheMiddleware } from "@lindorm/conduit";
import { createFileCacheDriver } from "@lindorm/pylon";
import { isCacheHit } from "./cache-hit.js";
import type { EnrichClientOptions } from "./deezer-client.js";

/** Odesli platform keys → SongLink.provider (names are 1:1). Coverage is best-effort: any subset of
 *  these may be present on a given track, seed-dependent. (Napster dropped 2026-07 — the service
 *  shut down. `tidal` stays until its direct keyed client lands, then it moves off Odesli too.) */
export const ODESLI_PROVIDERS = ["tidal", "spotify", "youtube", "soundcloud"] as const;

type PlatformLink = { url?: string; entityUniqueId?: string };
export type OdesliResponse = {
  linksByPlatform?: Record<string, PlatformLink | undefined>;
  entitiesByUniqueId?: Record<string, { id?: string } | undefined>;
};

export type OdesliLink = { provider: string; url: string; externalId: string | null };

/** Extract our whitelisted providers from an Odesli response, resolving each platform's native id
 *  via `entitiesByUniqueId`. Pure — the unit under test; `createOdesliClient().lookup` wraps IO. */
export const parseOdesliLinks = (data: OdesliResponse): OdesliLink[] => {
  const links = data.linksByPlatform ?? {};
  const entities = data.entitiesByUniqueId ?? {};
  const out: OdesliLink[] = [];
  for (const provider of ODESLI_PROVIDERS) {
    const hit = links[provider];
    if (!hit?.url) continue;
    const externalId = hit.entityUniqueId
      ? (entities[hit.entityUniqueId]?.id ?? null)
      : null;
    out.push({ provider, url: hit.url, externalId });
  }
  return out;
};

export type OdesliClient = {
  lookup(seedUrl: string): Promise<OdesliLink[]>;
  /** True when the last call was served from disk (a cache HIT) — the worker skips its throttle. */
  fromCache(): boolean;
};

/** Odesli / song.link aggregator. One lookup from a seed URL (a matched Apple or Deezer link we
 *  already hold) returns the same track across many services. We harvest only the long-tail
 *  providers we have NO direct client for; Deezer/Apple/iTunes stay owned by their own workers.
 *  Captured to / replayed from disk so a DB loss rebuilds from local files rather than re-hitting
 *  Odesli (whose 6s spacing makes a re-crawl especially slow). Works keyless (~10/min IP cap); an
 *  optional `apiKey` (free, from developers@song.link) is added as `?key=` to lift that limit. */
export const createOdesliClient = ({
  rawDir,
  offline,
  logger,
  apiKey,
}: EnrichClientOptions): OdesliClient => {
  const client = new Conduit({
    baseURL: "https://api.song.link",
    timeout: 15_000,
    logger,
    retryOptions: { maxAttempts: 3, strategy: "exponential" },
    middleware: [
      createConduitCacheMiddleware({
        driver: createFileCacheDriver(rawDir),
        offline,
        methods: ["GET"],
      }),
    ],
  });

  let lastHit = false;
  return {
    fromCache: () => lastHit,
    async lookup(seedUrl) {
      lastHit = false;
      const res = await client.get<OdesliResponse>("/v1-alpha.1/links", {
        query: { url: seedUrl, userCountry: "US", ...(apiKey ? { key: apiKey } : {}) },
      });
      lastHit = isCacheHit(res);
      return parseOdesliLinks(res.data);
    },
  };
};
