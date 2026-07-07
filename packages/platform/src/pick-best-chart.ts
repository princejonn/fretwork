import type { SongChart } from "@fretwork/contract";
import type { Settings } from "./settings-store";

/**
 * Which chart of a song we'd auto-download given the user's {@link Settings}. App-global + pure so
 * the same pick drives both the "Pinned" highlight on song detail and a future "download this song"
 * action. (Belongs in the API eventually — it can't yet, since user settings live only on the
 * client.)
 *
 * A chart must satisfy every *required* instrument to be a candidate ({@link satisfiesRequired}).
 * Among candidates the best is chosen by comparing, in order (each a tiebreak for the previous):
 *   1. top authors — the chart's **primary** author (position 0) ranked in author-priority order.
 *      Only the primary counts: a priority author merely *credited* on someone else's chart (e.g.
 *      "Community, Neversoft") is not a chart *by* them, so it doesn't score.
 *   2. all wanted instruments — how many of the user's settings instruments the chart covers
 *   3. official authors
 *   4. most instruments
 *   5. fewest errors → 6. fewest warnings → 7. fewest info
 * Ties keep the earlier chart (the API's order).
 */

const severityCount = (chart: SongChart, sev: "error" | "warning" | "info"): number =>
  chart.issues.reduce((n, i) => (i.severity === sev ? n + i.count : n), 0);

/** Lexicographic compare of two score tuples — true when `a` beats `b` (higher wins each slot). */
const beats = (a: number[], b: number[]): boolean => {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] > b[i];
  return false; // full tie → not strictly better
};

/** A chart is a candidate only if it charts every instrument the user marked required (an AND). */
export const satisfiesRequired = (chart: SongChart, settings: Settings): boolean =>
  settings.instruments
    .filter((i) => i.required)
    .every((r) => chart.instruments.some((i) => i.instrument === r.key));

/** Score tuple for a chart, higher = better, compared left→right. Exported for the row builder so
 *  the display + the pick share one ranking. */
export const chartScore = (chart: SongChart, settings: Settings): number[] => {
  const priorityNames = settings.authorPriority.map((a) => a.name);
  const wantedKeys = settings.instruments.map((i) => i.key);
  // Only the PRIMARY author (position 0) counts — a priority author credited on someone else's
  // chart isn't a chart by them.
  const primaryAuthor = chart.authors[0];
  const authorIdx = primaryAuthor ? priorityNames.indexOf(primaryAuthor) : -1;
  const authorScore = authorIdx === -1 ? 0 : priorityNames.length - authorIdx;
  const wantedCount = wantedKeys.filter((k) =>
    chart.instruments.some((i) => i.instrument === k),
  ).length;
  return [
    authorScore,
    wantedCount,
    chart.official ? 1 : 0,
    chart.instruments.length,
    -severityCount(chart, "error"),
    -severityCount(chart, "warning"),
    -severityCount(chart, "info"),
  ];
};

/** The single best chart to download, or null when none charts the required instruments. */
export const pickBestChart = (
  charts: SongChart[],
  settings: Settings,
): SongChart | null => {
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
