// A version- and rename-proof content key for a chart. Bridge-style renaming edits song.ini metadata
// (name/artist/album/charter) but never the notes, and enchor's per-tier hashes drift across scan-chart
// versions — so we key on DETERMINISTIC content facets instead: the sorted per-tier note counts + peak
// NPS, the audio length, and the instrument set. Note counts are exact integers (version-stable); the
// key resolves ~99% of charts to a single catalog song. Both the proxy (from stored facets) and the
// desktop scanner (from scan-chart) build the SAME key, so the client matches by set membership.

/** A charted tier's identity-relevant content stats (one per instrument × difficulty). */
export interface FingerprintTier {
  noteCount: number;
  /** Peak notes-per-second (rounded to 1 dp on both sides so tiny float differences don't matter). */
  maxNps: number;
}

export interface ChartFingerprintInput {
  tiers: FingerprintTier[];
  /** Audio length in whole seconds (enchor's `song_length`; scan-chart's `song_length`). Null if unknown. */
  lengthSec: number | null;
  /** Charted instrument keys, e.g. `["guitar", "drums"]`. */
  instruments: string[];
}

// Round to 1 dp as a stable string (3 and 3.0 both → "3").
const nps1 = (n: number): string => String(Math.round(n * 10) / 10);

/**
 * Build the content fingerprint. Deterministic: tiers sorted by (noteCount, maxNps), instruments
 * sorted — so the same chart always yields the same key regardless of read order.
 */
export const chartFingerprint = (input: ChartFingerprintInput): string => {
  const tiers = [...input.tiers]
    .sort((a, b) => a.noteCount - b.noteCount || a.maxNps - b.maxNps)
    .map((t) => `${t.noteCount}:${nps1(t.maxNps)}`)
    .join(",");
  const instruments = [...input.instruments].sort().join(",");
  return `${tiers}|${input.lengthSec ?? ""}|${instruments}`;
};
