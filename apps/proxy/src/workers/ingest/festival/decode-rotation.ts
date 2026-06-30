import { isString } from "@lindorm/is";

export type RotationTrack = { title: string; artist: string };
export type Rotation = { date: string | null; tracks: RotationTrack[] };

const day = (iso: unknown): string | null => (isString(iso) ? iso.slice(0, 10) : null);

/**
 * Derive Fortnite Festival's "free today" rotation from the FNFestival mirror
 * (docs/11). The public Epic catalog doesn't expose the rotation, but the mirror
 * stamps each track with `lastFeatured` and the feed with `_metadata.lastUpdated`
 * (refreshed daily ~00:00 UTC) — so today's free set is the tracks whose
 * `lastFeatured` day equals the `lastUpdated` day. Returns title+artist only
 * (Festival is just a setlist source; we match to our catalog by name).
 */
export const decodeRotation = (mirror: unknown): Rotation => {
  if (!mirror || typeof mirror !== "object") return { date: null, tracks: [] };
  const feed = mirror as Record<string, unknown>;
  const meta = (feed._metadata ?? {}) as Record<string, unknown>;
  const date = day(meta.lastUpdated);

  const tracks: RotationTrack[] = [];
  for (const [key, value] of Object.entries(feed)) {
    if (key.startsWith("_") || !value || typeof value !== "object") continue;
    const t = value as Record<string, unknown>;
    if (date && day(t.lastFeatured) === date && isString(t.title) && isString(t.artist))
      tracks.push({ title: t.title, artist: t.artist });
  }
  return { date, tracks };
};
