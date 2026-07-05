import { Conduit } from "@lindorm/conduit";

/** Apple iTunes Search API — keyless. One lookup yields the Apple Music link (`trackViewUrl`, also
 *  the embed base via a host-swap), a conditional iTunes Store link (gated on `trackPrice`), and a
 *  stable preview. */
const client = new Conduit({
  baseURL: "https://itunes.apple.com",
  timeout: 15_000,
  retryOptions: { maxAttempts: 3, strategy: "exponential" },
});

export type AppleTrack = {
  trackId: number;
  collectionId: number;
  artistName: string;
  trackName: string;
  trackViewUrl: string;
  previewUrl: string | null;
  trackPrice: number | null;
};

export const searchAppleSong = async (
  artist: string,
  title: string,
): Promise<AppleTrack[]> => {
  const res = await client.get<{ results: AppleTrack[] }>("/search", {
    query: { term: `${artist} ${title}`, entity: "song", limit: 5, country: "US" },
  });
  return res.data.results ?? [];
};
