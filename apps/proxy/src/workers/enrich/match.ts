import { fold, primaryArtist } from "@fretwork/core";

// Fold-normalized "close enough": equal, or one contains the other (handles "(Live)", "- Remaster",
// featured-artist noise), guarded so short strings don't match by accident.
const near = (a: string, b: string): boolean =>
  a === b || (a.length > 2 && b.length > 2 && (a.includes(b) || b.includes(a)));

/**
 * True when a provider search result plausibly IS this song. We take the provider's top-ranked
 * candidates and accept the first whose folded title AND primary artist are `near` ours — so a
 * wrong-but-popular hit isn't stored. A miss becomes a `no_match` (still recorded, so we don't retry).
 */
export const isSongMatch = (
  want: { artist: string; name: string },
  got: { artist: string; title: string },
): boolean => {
  const wt = fold(want.name);
  const gt = fold(got.title);
  if (!wt || !gt || !near(wt, gt)) return false;
  const wa = fold(primaryArtist(want.artist));
  const ga = fold(primaryArtist(got.artist));
  return !!wa && !!ga && near(wa, ga);
};
