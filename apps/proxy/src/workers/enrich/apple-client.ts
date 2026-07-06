import { Conduit, createConduitCacheMiddleware } from "@lindorm/conduit";
import { createFileCacheDriver } from "@lindorm/pylon";
import { isCacheHit } from "./cache-hit.js";
import type { EnrichClientOptions } from "./deezer-client.js";

export type AppleTrack = {
  trackId: number;
  collectionId: number;
  artistName: string;
  trackName: string;
  trackViewUrl: string;
  previewUrl: string | null;
  trackPrice: number | null;
  artworkUrl100: string | null;
};

export type AppleClient = {
  searchSong(artist: string, title: string): Promise<AppleTrack[]>;
  /** True when the last call was served from disk (a cache HIT) — the worker skips its throttle. */
  fromCache(): boolean;
};

/** Apple iTunes Search API — keyless. One lookup yields the Apple Music link (`trackViewUrl`, also
 *  the embed base via a host-swap), a conditional iTunes Store link (gated on `trackPrice`), and a
 *  stable preview. Captured to / replayed from disk so a DB loss rebuilds from local files rather
 *  than re-hitting Apple. */
export const createAppleClient = ({
  rawDir,
  offline,
  logger,
}: EnrichClientOptions): AppleClient => {
  const client = new Conduit({
    baseURL: "https://itunes.apple.com",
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
    async searchSong(artist, title) {
      lastHit = false;
      const res = await client.get<{ results: AppleTrack[] }>("/search", {
        query: { term: `${artist} ${title}`, entity: "song", limit: 5, country: "US" },
      });
      lastHit = isCacheHit(res);
      return res.data.results ?? [];
    },
  };
};
