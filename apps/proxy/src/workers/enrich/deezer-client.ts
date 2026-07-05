import { Conduit } from "@lindorm/conduit";

/** Deezer public API — keyless. Artist images (`picture_xl`, stable + CORS-open) and track
 *  matches (link + id; previews are signed/expiring so we don't store them — the embed handles
 *  playback). */
const client = new Conduit({
  baseURL: "https://api.deezer.com",
  timeout: 15_000,
  retryOptions: { maxAttempts: 3, strategy: "exponential" },
});

export type DeezerArtist = { id: number; name: string; picture_xl: string; link: string };
export type DeezerTrack = {
  id: number;
  title: string;
  link: string;
  artist: { name: string };
};

/** Deezer advanced-query terms are quote-delimited; strip quotes from the values. */
const clean = (s: string): string => s.replace(/"/g, " ").trim();

export const searchDeezerArtist = async (name: string): Promise<DeezerArtist | null> => {
  const res = await client.get<{ data: DeezerArtist[] }>("/search/artist", {
    query: { q: name, limit: 1 },
  });
  return res.data.data?.[0] ?? null;
};

export const searchDeezerTrack = async (
  artist: string,
  title: string,
): Promise<DeezerTrack[]> => {
  const res = await client.get<{ data: DeezerTrack[] }>("/search", {
    query: { q: `artist:"${clean(artist)}" track:"${clean(title)}"`, limit: 5 },
  });
  return res.data.data ?? [];
};
