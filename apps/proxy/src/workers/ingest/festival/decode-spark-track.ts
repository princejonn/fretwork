import { isString } from "@lindorm/is";

/**
 * One Fortnite Festival catalog track. We use Festival purely as a setlist source
 * — there are no downloadable Festival charts — so all we keep is what matches a
 * track to our community catalog: title + artist (folded). `isEpicOriginal` flags
 * Epic's own songs (artist "Epic Games"), which essentially never have an enchor
 * chart. Everything else in the Epic feed (intensities, art, audio, ISRC…) is
 * irrelevant to us and dropped.
 */
export type SparkTrack = {
  sparkId: string;
  title: string;
  artist: string;
  isEpicOriginal: boolean;
};

const str = (v: unknown): string | null => (isString(v) && v.length ? v : null);

/**
 * Decode one `spark-tracks` entry. `entry` is the value at a spark id; the real
 * metadata lives under `entry.track`. Returns null for malformed entries (the
 * page also carries `_`-prefixed scalar metadata that has no `track`, and any
 * entry lacking a usable title/artist).
 */
export const decodeSparkTrack = (sparkId: string, entry: unknown): SparkTrack | null => {
  if (!entry || typeof entry !== "object") return null;
  const track = (entry as Record<string, unknown>).track;
  if (!track || typeof track !== "object") return null;
  const t = track as Record<string, unknown>;

  const title = str(t.tt);
  const artist = str(t.an);
  if (!title || !artist) return null;

  return { sparkId, title, artist, isEpicOriginal: artist === "Epic Games" };
};
