import { Conduit, createConduitCacheMiddleware } from "@lindorm/conduit";
import { createFileCacheDriver } from "@lindorm/pylon";
import { isCacheHit } from "./cache-hit.js";
import type { EnrichClientOptions } from "./deezer-client.js";

/** An LRCLIB record. `syncedLyrics` is LRC (`[mm:ss.xx]` per line) — the field we actually want;
 *  `duration` is in seconds (fractional). Instrumental tracks carry no lyrics. */
export type LrclibRecord = {
  id: number;
  trackName: string;
  artistName: string;
  albumName: string | null;
  duration: number | null;
  instrumental: boolean;
  plainLyrics: string | null;
  syncedLyrics: string | null;
};

export type LrclibClient = {
  /** Exact lookup (artist + title [+ album] [+ duration]). Null when LRCLIB has no such track (404). */
  get(
    artist: string,
    title: string,
    album: string | null,
    duration: number | null,
  ): Promise<LrclibRecord | null>;
  /** Fuzzy fallback — free-text query, ranked candidates. */
  search(artist: string, title: string): Promise<LrclibRecord[]>;
  /** True when the last call was served from disk (a cache HIT) — the worker skips its throttle. */
  fromCache(): boolean;
};

/** LRCLIB answers a miss with a plain 404 — a normal outcome, not an error. (Conduit's default
 *  retry only fires on NetworkError/502/503/504, so a 404 costs exactly one request.) */
const isNotFound = (error: unknown): boolean =>
  (error as { status?: number })?.status === 404;

/**
 * LRCLIB (https://lrclib.net) — free, keyless, community-sourced SYNCED lyrics. The same source
 * Bridge uses. Two paths: `/api/get` is an exact artist+title(+duration) match, `/api/search` is the
 * fuzzy fallback for when the chart's credit doesn't line up with the commercial release.
 *
 * Every request is captured to / replayed from disk (same raw tree as enchor/Deezer/Apple), so a DB
 * loss rebuilds lyrics from local files instead of re-hammering a free community API.
 */
export const createLrclibClient = ({
  rawDir,
  offline,
  logger,
}: EnrichClientOptions): LrclibClient => {
  const client = new Conduit({
    // ⚠ baseURL carries NO path. A leading-slash path REPLACES the base path per standard URL
    // resolution, so a `baseURL: ".../api"` + `get("/get")` would silently resolve to
    // `lrclib.net/get` — which serves the WEBSITE (HTML, 200 OK), not the API. That returns a
    // truthy unparsed string, not a 404, so every lookup looks like a hit and stores an empty match.
    // Keep the `/api` prefix on the paths below. (Deezer/Apple dodge this: their baseURLs are bare
    // hosts.)
    baseURL: "https://lrclib.net",
    timeout: 15_000,
    logger,
    // LRCLIB asks clients to identify themselves (and to be gentle — it's donation-funded).
    headers: { "User-Agent": "fretwork-proxy (https://github.com/jonnnnn/fretwork)" },
    retryOptions: { maxAttempts: 3, strategy: "exponential" },
    middleware: [
      createConduitCacheMiddleware({
        driver: createFileCacheDriver(rawDir),
        offline,
        methods: ["GET"],
      }),
    ],
  });

  /** A real LRCLIB record always has a numeric `id`. Anything else — an HTML page, an error body, a
   *  shape change — is NOT a match, and must never be stored as one. */
  const asRecord = (data: unknown): LrclibRecord | null => {
    const record = data as LrclibRecord | null;
    return record && typeof record.id === "number" ? record : null;
  };

  let lastHit = false;
  return {
    fromCache: () => lastHit,
    async get(artist, title, album, duration) {
      lastHit = false;
      try {
        const res = await client.get<LrclibRecord>("/api/get", {
          query: {
            artist_name: artist,
            track_name: title,
            ...(album ? { album_name: album } : {}),
            ...(duration ? { duration: Math.round(duration) } : {}),
          },
        });
        lastHit = isCacheHit(res);
        return asRecord(res.data);
      } catch (error) {
        if (isNotFound(error)) return null;
        throw error;
      }
    },
    async search(artist, title) {
      lastHit = false;
      const res = await client.get<LrclibRecord[]>("/api/search", {
        query: { q: `${artist} ${title}` },
      });
      lastHit = isCacheHit(res);
      const data = res.data;
      if (!Array.isArray(data)) return [];
      return data.filter((c): c is LrclibRecord => asRecord(c) !== null);
    },
  };
};
