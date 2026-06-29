// Artist-credit parsing. enchor's `artist` field is a free string that sometimes
// carries a featured credit ("Eminem feat. Rihanna"). For the Artist dimension we
// file a song under its PRIMARY artist (unlike charters, where we split into all
// credits) — the full credit stays on the song for display.

const FEAT = "feat\\.?|ft\\.?|featuring";

/**
 * The primary artist: drop a "(feat. …)" parenthetical and anything after an
 * inline "feat./ft./featuring", so "Eminem feat. Rihanna" → "Eminem" and
 * "Altermind (feat. Lauren Babic)" → "Altermind". A "&"/"," (band names like
 * "Simon & Garfunkel") is left intact. Never blanks the value out.
 */
export const primaryArtist = (value: string | null | undefined): string => {
  const raw = (value ?? "").trim();
  const primary = raw
    .replace(new RegExp(`\\s*\\((?:${FEAT})\\b[^)]*\\)`, "gi"), "") // "(feat. …)"
    .replace(new RegExp(`\\s+(?:${FEAT})\\b.*$`, "i"), "") // inline "feat. …"
    .trim();
  return primary || raw;
};
