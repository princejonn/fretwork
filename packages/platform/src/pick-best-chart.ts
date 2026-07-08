import type { Settings } from "./settings-store";

/** The minimal per-chart shape the pick needs. Satisfied by the full `SongChart` (detail) AND the
 *  narrow `SongCardChart` (list endpoints), so the same ranking runs on both. */
export interface ChartLike {
  instruments: { instrument: string; difficulties: string[]; rating?: number | null }[];
  authors: string[];
  official: boolean;
  issues: { severity: "error" | "warning" | "info"; count: number }[];
}

/**
 * Which chart of a song we'd auto-download given the user's {@link Settings}. App-global + pure so
 * the same pick drives both the "Pinned" highlight on song detail and a future "download this song"
 * action. (Belongs in the API eventually — it can't yet, since user settings live only on the
 * client.)
 *
 * A chart must satisfy every *required* instrument to be a candidate ({@link satisfiesRequired}).
 * Among candidates the best is chosen by comparing, in order (each a tiebreak for the previous):
 *   1. top authors — the chart's **primary** author (position 0) ranked in author-priority order.
 *      The primary is the strong signal: a community chart that merely *credits* a priority author
 *      (e.g. "Community, Neversoft") is not a chart *by* them.
 *   2. credited official priority author — a *lower* weight so it never overrides the primary: when a
 *      priority author who is an **official** studio is credited anywhere, that chart edges ahead
 *      (a Neversoft-credited port beats an unrelated chart, but not a primary-Neversoft chart).
 *   3. all wanted instruments — how many of the user's settings instruments the chart covers
 *   4. official authors
 *   5. most instruments
 *   6. fewest errors → 7. fewest warnings → 8. fewest info
 * Ties keep the earlier chart (the API's order).
 */

const severityCount = (chart: ChartLike, sev: "error" | "warning" | "info"): number =>
  chart.issues.reduce((n, i) => (i.severity === sev ? n + i.count : n), 0);

/** Lexicographic compare of two score tuples — true when `a` beats `b` (higher wins each slot). */
const beats = (a: number[], b: number[]): boolean => {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] > b[i];
  return false; // full tie → not strictly better
};

/**
 * A chart is a candidate only if it charts every instrument the user marked required (an AND) AND —
 * for each of those required instruments — charts every difficulty tier the user marked required.
 * So "require guitar + hard" drops a chart whose guitar is expert-only, even if some other
 * instrument has hard. Required difficulties apply *to the required instruments*: with no required
 * instrument there is nothing to check them against, so they're a no-op (surfaced in the settings UI).
 */
export const satisfiesRequired = (chart: ChartLike, settings: Settings): boolean =>
  settings.instruments
    .filter((i) => i.required)
    .every((r) => {
      const charted = chart.instruments.find((i) => i.instrument === r.key);
      return (
        !!charted &&
        settings.requiredDifficulties.every((d) => charted.difficulties.includes(d))
      );
    });

/** Score tuple for a chart, higher = better, compared left→right. Exported for the row builder so
 *  the display + the pick share one ranking. */
export const chartScore = (chart: ChartLike, settings: Settings): number[] => {
  const priorityNames = settings.authorPriority.map((a) => a.name);
  const officialPriority = new Set(
    settings.authorPriority.filter((a) => a.official).map((a) => a.name),
  );
  const wantedKeys = settings.instruments.map((i) => i.key);
  // Primary author (position 0) is the strong signal — a priority author credited on someone else's
  // chart isn't a chart by them.
  const primaryAuthor = chart.authors[0];
  const authorIdx = primaryAuthor ? priorityNames.indexOf(primaryAuthor) : -1;
  const authorScore = authorIdx === -1 ? 0 : priorityNames.length - authorIdx;
  // Lower-weighted: a credited *official* priority author (anywhere) still means something.
  const officialCredited = chart.authors.some((n) => officialPriority.has(n)) ? 1 : 0;
  const wantedCount = wantedKeys.filter((k) =>
    chart.instruments.some((i) => i.instrument === k),
  ).length;
  return [
    authorScore,
    officialCredited,
    wantedCount,
    chart.official ? 1 : 0,
    chart.instruments.length,
    -severityCount(chart, "error"),
    -severityCount(chart, "warning"),
    -severityCount(chart, "info"),
  ];
};

/** The single best chart to download, or null when none charts the required instruments. Generic so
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
