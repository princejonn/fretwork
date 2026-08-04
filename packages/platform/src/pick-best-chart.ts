import type { ScannedLibraryChart } from "./library-scanner";
import type { Settings } from "./settings-store";

/** The minimal per-chart shape the pick needs. Satisfied by the full `SongChart` (detail) AND the
 *  narrow `SongCardChart` (list endpoints), so the same ranking runs on both. */
export interface ChartLike {
  instruments: { instrument: string; difficulties: string[]; rating?: number | null }[];
  authors: string[];
  official: boolean;
  issues: { severity: "error" | "warning" | "info"; count: number }[];
  /** Exact enchor download md5 (full `SongChart` only; absent on the narrow card chart). Lets the
   *  library matcher flag an installed chart on the byte-identical fast path. */
  md5?: string | null;
  /** Rename-proof content fingerprint (both chart shapes carry it) — the library matcher's ~99% path. */
  contentKey?: string;
}

/**
 * Which chart of a song we'd auto-download given the user's {@link Settings}. App-global + pure so
 * the same pick drives both the "Pinned" highlight on song detail and a future "download this song"
 * action. **Stays client-only, permanently** — the pick is a pure function of per-user settings whose
 * combination space is far too large to cache server-side, and settings live only on the client. It
 * does NOT move to the API.
 *
 * Two-stage pick:
 *   - **Candidacy — a hard filter ({@link satisfiesRequired}).** The chart must clear EVERY *required*
 *     constraint: every required instrument (charted, at each tier that instrument requires), AND — when
 *     the user has required authors — its **primary** author is one of them (ANY). No candidate ⇒
 *     `null` (no pick; the hidden-charts UI still reveals the filtered charts).
 *   - **Ranking — a weighted sub-score ({@link chartScore}).** Among candidates, sum the *preferred*
 *     signals, each normalised to 0..1 then weighted: wanted-instrument coverage (**3**, the heavy
 *     term), preferred-author priority (2), preferred difficulty (1.5), a credited official priority
 *     author (1), the chart being official (0.5), instrument count (0.25). Then a STRICT tiebreak on
 *     cleanliness (fewest errors → warnings → info), then the API's order. Cleanliness is kept OUT of
 *     the weighted sum so a chart's raw issue counts (which can be in the thousands) can't dominate by
 *     magnitude. A big win on one preferred term can outweigh a small deficit on another — the point of
 *     weighting over the old strict lexicographic ladder.
 */

const severityCount = (chart: ChartLike, sev: "error" | "warning" | "info"): number =>
  chart.issues.reduce((n, i) => (i.severity === sev ? n + i.count : n), 0);

/** Lexicographic compare of two score tuples — true when `a` beats `b` (higher wins each slot). */
const beats = (a: number[], b: number[]): boolean => {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] > b[i];
  return false; // full tie → not strictly better
};

/**
 * A chart is a candidate only if it clears every REQUIRED constraint:
 *   - **instruments + their tiers:** for every required instrument, the chart charts it AND charts every
 *     tier that instrument marks required (both ANDs, per-instrument — a required tier only bites on a
 *     required instrument; the "either tier is fine" case is the ordered preference list).
 *   - **authors:** when the user has any required authors, the chart's **primary** author is one of them
 *     (ANY). This hard-filters — a song with no chart by a required author yields no pick.
 * PREFERRED instruments/tiers/authors are NOT filters — they only weigh {@link chartScore}.
 */
export const satisfiesRequired = (chart: ChartLike, settings: Settings): boolean => {
  const instrumentsOk = settings.instruments
    .filter((pref) => pref.required)
    .every((pref) => {
      const inst = chart.instruments.find((i) => i.instrument === pref.key);
      if (inst == null) return false;
      return pref.difficulties
        .filter((d) => d.required)
        .every((d) => inst.difficulties.includes(d.key));
    });
  if (!instrumentsOk) return false;

  const requiredAuthors = settings.authorPriority
    .filter((a) => a.required)
    .map((a) => a.name);
  if (requiredAuthors.length === 0) return true;
  const primary = chart.authors[0];
  return primary != null && requiredAuthors.includes(primary);
};

/** Shared instrument-coverage test: every `wanted` instrument must be charted, and every tier listed for
 *  it must be among that instrument's charted tiers. The library's negative filters differ only in WHICH
 *  instruments/tiers they hand in (required-only vs. every selected). */
const instrumentsSatisfied = (
  chart: ChartLike,
  wanted: { key: string; tiers: string[] }[],
): boolean =>
  wanted.every((w) => {
    const inst = chart.instruments.find((i) => i.instrument === w.key);
    if (inst == null) return false;
    return w.tiers.every((t) => inst.difficulties.includes(t));
  });

/**
 * The instrument+difficulty half of {@link satisfiesRequired}, WITHOUT the author clause: for every
 * REQUIRED instrument the chart charts it, AND charts every tier that instrument marks required. Used by
 * the library negative-filter (which judges authorship separately, from the resolve match, not the scan).
 */
export const satisfiesRequiredInstruments = (
  chart: ChartLike,
  settings: Settings,
): boolean =>
  instrumentsSatisfied(
    chart,
    settings.instruments
      .filter((pref) => pref.required)
      .map((pref) => ({
        key: pref.key,
        tiers: pref.difficulties.filter((d) => d.required).map((d) => d.key),
      })),
  );

/**
 * The stricter library test: EVERY selected instrument and EVERY selected tier must be charted —
 * `required` flags are IGNORED (a preferred selection is treated as mandatory here). No author clause.
 * A chart that clears {@link satisfiesRequiredInstruments} but not this is "installed but under-charted
 * vs. your preferences".
 */
export const satisfiesPreferredInstruments = (
  chart: ChartLike,
  settings: Settings,
): boolean =>
  instrumentsSatisfied(
    chart,
    settings.instruments.map((pref) => ({
      key: pref.key,
      tiers: pref.difficulties.map((d) => d.key),
    })),
  );

/** Adapt a scanned installed chart to {@link ChartLike} so the library filters reuse the same
 *  instrument/difficulty predicates as the pick. The scan carries no author/official/issue data —
 *  authorship is judged separately (from the resolve match) — so those are empty. */
export const scannedToChartLike = (rec: ScannedLibraryChart): ChartLike => ({
  instruments: rec.instruments,
  authors: [],
  official: false,
  issues: [],
});

// PO-approved weights for the preferred sub-score. Each term is normalised to 0..1 first (below), so
// these express relative importance directly — coverage is the heavy term, instrument count a nudge.
const WEIGHTS = {
  coverage: 3,
  authorRank: 2,
  difficulty: 1.5,
  officialCredited: 1,
  official: 0.5,
  instrumentCount: 0.25,
} as const;
// Rough ceiling for normalising the "how complete is this chart" instrument-count bonus.
const MAX_INSTRUMENTS = 8;

/**
 * Ranking score for a candidate chart: `[weightedPreferenceSubScore, -errors, -warnings, -info]`,
 * compared left→right (higher wins; ties fall through to the API's order). The first slot is the
 * weighted sum of the PREFERRED signals — each normalised to 0..1 then × its {@link WEIGHTS} — so a
 * strong showing on one can outweigh a small deficit on another. Cleanliness is a STRICT tiebreak
 * (kept out of the weighted sum so huge issue counts can't dominate). Required signals don't appear
 * here — they're hard-filtered by {@link satisfiesRequired}.
 */
export const chartScore = (chart: ChartLike, settings: Settings): number[] => {
  const priorityNames = settings.authorPriority.map((a) => a.name);
  const officialPriority = new Set(
    settings.authorPriority.filter((a) => a.official).map((a) => a.name),
  );
  const wantedKeys = settings.instruments.map((i) => i.key);
  const primaryAuthor = chart.authors[0];

  // Coverage: fraction of the user's instruments this chart charts.
  const coverage = wantedKeys.length
    ? wantedKeys.filter((k) => chart.instruments.some((i) => i.instrument === k)).length /
      wantedKeys.length
    : 0;

  // Preferred-author priority: the primary author's rank in the list (top = 1, bottom → 1/N, 0 if
  // unmatched). The primary is the strong signal — a merely-credited priority author doesn't count.
  const authorIdx = primaryAuthor ? priorityNames.indexOf(primaryAuthor) : -1;
  const authorRank =
    authorIdx === -1 || priorityNames.length === 0
      ? 0
      : (priorityNames.length - authorIdx) / priorityNames.length;

  // A credited (anywhere) official priority author still means something (a smaller weight).
  const officialCredited = chart.authors.some((n) => officialPriority.has(n)) ? 1 : 0;

  // Preferred difficulty: per instrument that HAS preferred tiers, the highest-priority tier the chart
  // charts on it as a rank fraction (top tier = 1); averaged over those instruments (0 if none set).
  const withTiers = settings.instruments.filter((i) => i.difficulties.length > 0);
  const difficulty = withTiers.length
    ? withTiers.reduce((sum, pref) => {
        const inst = chart.instruments.find((i) => i.instrument === pref.key);
        if (inst == null) return sum;
        const idx = pref.difficulties.findIndex((d) => inst.difficulties.includes(d.key));
        return idx === -1
          ? sum
          : sum + (pref.difficulties.length - idx) / pref.difficulties.length;
      }, 0) / withTiers.length
    : 0;

  const official = chart.official ? 1 : 0;
  const instrumentCount = Math.min(chart.instruments.length / MAX_INSTRUMENTS, 1);

  const weighted =
    WEIGHTS.coverage * coverage +
    WEIGHTS.authorRank * authorRank +
    WEIGHTS.difficulty * difficulty +
    WEIGHTS.officialCredited * officialCredited +
    WEIGHTS.official * official +
    WEIGHTS.instrumentCount * instrumentCount;

  return [
    weighted,
    -severityCount(chart, "error"),
    -severityCount(chart, "warning"),
    -severityCount(chart, "info"),
  ];
};

/** The single best chart to download, or null when no chart clears the required filter. Generic so
 *  it returns the same chart type it was given (full `SongChart` or narrow `SongCardChart`). */
export const pickBestChart = <T extends ChartLike>(
  charts: T[],
  settings: Settings,
): T | null => {
  const candidates = charts.filter((c) => satisfiesRequired(c, settings));
  if (candidates.length === 0) return null;

  let best = candidates[0];
  let bestScore = chartScore(best, settings);
  for (const chart of candidates.slice(1)) {
    const score = chartScore(chart, settings);
    if (beats(score, bestScore)) {
      best = chart;
      bestScore = score;
    }
  }
  return best;
};
