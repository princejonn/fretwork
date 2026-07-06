import { Conduit } from "@lindorm/conduit";
import { createFileCaptureMiddleware } from "../ingest/conduit-file-capture-middleware.js";
import type { EnrichClientOptions } from "./deezer-client.js";

export type AppleTrack = {
  trackId: number;
  collectionId: number;
  artistName: string;
  trackName: string;
  trackViewUrl: string;
  previewUrl: string | null;
  trackPrice: number | null;
};

export type AppleClient = {
  searchSong(artist: string, title: string): Promise<AppleTrack[]>;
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
    middleware: [createFileCaptureMiddleware({ dir: rawDir, offline })],
  });

  return {
    async searchSong(artist, title) {
      const res = await client.get<{ results: AppleTrack[] }>("/search", {
        query: { term: `${artist} ${title}`, entity: "song", limit: 5, country: "US" },
      });
      return res.data.results ?? [];
    },
  };
};
