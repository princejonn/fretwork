// Album identity. enchor's `album` field is frequently a junk placeholder rather
// than a real album ("single", "-", "n/a", "youtube", "Unknown Album", …). Those
// map to "no album" (a null Album FK on the song) rather than fabricating an album.

const ALBUM_PLACEHOLDERS = new Set([
  "",
  "-",
  "--",
  "n/a",
  "na",
  "none",
  "no album",
  "single",
  "singles",
  "tba",
  "va",
  "various",
  "various albums",
  "various artists",
  "youtube",
]);

/** True when an album value is empty / a known junk placeholder / "unknown". */
export const isPlaceholderAlbum = (value: string | null | undefined): boolean => {
  const normalized = (value ?? "").trim().toLowerCase();
  return normalized.includes("unknown") || ALBUM_PLACEHOLDERS.has(normalized);
};
