import { Conduit, createConduitCacheMiddleware } from "@lindorm/conduit";
import type { ILogger } from "@lindorm/logger";
import { createFileCacheDriver } from "@lindorm/pylon";
import { isCacheHit } from "./cache-hit.js";

export type DeezerArtist = { id: number; name: string; picture_xl: string; link: string };
export type DeezerTrack = {
  id: number;
  title: string;
  link: string;
  artist: { name: string };
  album: { cover_xl: string | null };
};

export type DeezerClient = {
  searchArtist(name: string): Promise<DeezerArtist | null>;
  searchTrack(artist: string, title: string): Promise<DeezerTrack[]>;
  /** True when the last call was served from disk (a cache HIT) — the worker skips its throttle. */
  fromCache(): boolean;
};

export type EnrichClientOptions = {
  /** Root dir for raw-capture JSON (host-namespaced by the file-capture middleware). */
  rawDir: string;
  /** When true, replay from disk only — a cache miss throws instead of a live call. */
  offline?: boolean;
  /** Conduit logs every request/response (+ errors, e.g. provider rate-limits) through this. */
  logger: ILogger;
  /** Odesli only — its keyed tier (free, request from developers@song.link) lifts the ~10/min
   *  keyless cap. Passed as the `?key=` query param (NOT OAuth). Absent → keyless; others ignore it. */
  apiKey?: string;
};

/** Deezer advanced-query terms are quote-delimited; strip quotes from the values. */
const clean = (s: string): string => s.replace(/"/g, " ").trim();

/** Deezer public API — keyless. Artist images (`picture_xl`, stable + CORS-open) and track
 *  matches (link + id; previews are signed/expiring so we don't store them — the embed handles
 *  playback). Every request is captured to / replayed from disk so a DB loss rebuilds from local
 *  files rather than re-hitting Deezer. */
export const createDeezerClient = ({
  rawDir,
  offline,
  logger,
}: EnrichClientOptions): DeezerClient => {
  const client = new Conduit({
    baseURL: "https://api.deezer.com",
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
    async searchArtist(name) {
      lastHit = false;
      const res = await client.get<{ data: DeezerArtist[] }>("/search/artist", {
        query: { q: name, limit: 1 },
      });
      lastHit = isCacheHit(res);
      return res.data.data?.[0] ?? null;
    },
    async searchTrack(artist, title) {
      lastHit = false;
      const res = await client.get<{ data: DeezerTrack[] }>("/search", {
        query: { q: `artist:"${clean(artist)}" track:"${clean(title)}"`, limit: 5 },
      });
      lastHit = isCacheHit(res);
      return res.data.data ?? [];
    },
  };
};
