import { fold } from "@fretwork/core";

/**
 * Does this LRCLIB title carry the SAME WORDS as our chart's title?
 *
 * `isSongMatch` (used for Deezer/Apple links) is deliberately loose — and `fold` DROPS parentheticals
 * outright, so "LATATA" and "LATATA (Japanese ver.)" both fold to "latata". That's right for linking a
 * song to a streaming service (it IS the same song) and WRONG for lyrics: a Japanese version of a Korean
 * track has different words in a different language. Wrong-language lyrics are worse than none, so the
 * lyrics matcher gets its own, stricter rule.
 *
 * The rule: the base titles must fold-match, AND the qualifiers must be the SAME SET — except
 * feat.-credits, which name a performer, not a different recording ("Dead Memory (feat. Jake Luhrs)" and
 * "Dead Memory (feat. Jake Luhrs of August Burns Red)" are one song with one set of words).
 *
 * Everything else is rejected: `(Japanese ver.)`, `(Live)`, `(Acoustic)`, `- 2011 Remaster`, `(Karaoke)`,
 * `(Sped Up)` … We don't enumerate them — anything that isn't a feat.-credit is treated as a different
 * recording. Losing a match costs us coverage; taking a wrong one puts the wrong words in someone's game.
 */

/** Parenthetical/bracketed asides + a trailing " - …" (the Spotify/LRCLIB style, e.g. "- 2011 Remaster"). */
const splitQualifiers = (title: string): { base: string; qualifiers: string[] } => {
  const qualifiers: string[] = [];
  let base = title.replace(/[([{]([^)\]}]*)[)\]}]/g, (_, inner: string) => {
    qualifiers.push(inner);
    return " ";
  });
  const dash = base.match(/\s[-–—]\s+(.+)$/);
  if (dash) {
    qualifiers.push(dash[1]);
    base = base.slice(0, dash.index);
  }
  return { base, qualifiers };
};

/** A performer credit — same recording, same words. Not a version marker. */
const isFeatureCredit = (qualifier: string): boolean =>
  /^\s*(feat|ft|featuring|with)\b/i.test(qualifier);

const versionKeys = (qualifiers: string[]): string[] =>
  qualifiers
    .filter((q) => !isFeatureCredit(q))
    .map((q) => fold(q))
    .filter(Boolean)
    .sort();

export const lyricTitleMatches = (ourTitle: string, candidateTitle: string): boolean => {
  const ours = splitQualifiers(ourTitle);
  const theirs = splitQualifiers(candidateTitle);

  const base = fold(ours.base);
  if (!base || base !== fold(theirs.base)) return false;

  const a = versionKeys(ours.qualifiers);
  const b = versionKeys(theirs.qualifiers);
  return a.length === b.length && a.every((q, i) => q === b[i]);
};
