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
 * action. **Stays client-only, permanently** — the pick is a pure function of per-user settings whose
 * combination space is far too large to cache server-side, and settings live only on the client. It
 * does NOT move to the API.
 *
 * A chart is a candidate only if it clears the REQUIRED constraints — every required instrument AND
 * every required difficulty tier ({@link satisfiesRequired}). Among candidates the best is chosen by
 * comparing, in order (each a tiebreak for the previous):
 *   1. **required author** — the chart is BY a required author (its primary author is one of the
 *      user's `required` authors, ANY of them). The strongest signal; a required author never
 *      hard-*filters* the pick (you still get a chart if none match), but when one exists it wins.
 *   2. top authors — the chart's **primary** author (position 0) ranked in author-priority order.
 *      The primary is the strong signal: a community chart that merely *credits* a priority author
 *      (e.g. "Community, Neversoft") is not a chart *by* them.
 *   3. credited official priority author — a *lower* weight so it never overrides the primary: when a
 *      priority author who is an **official** studio is credited anywhere, that chart edges ahead
 *      (a Neversoft-credited port beats an unrelated chart, but not a primary-Neversoft chart).
 *   4. all wanted instruments — how many of the user's settings instruments the chart covers
 *   5. preferred difficulty — the highest-priority PREFERRED tier the chart covers (on every required
 *      instrument, else any), as a rank; 0 when it covers none. Required tiers gate candidacy, not here.
 *   6. official authors
 *   7. most instruments
 *   8. fewest errors → 9. fewest warnings → 10. fewest info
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
 * A chart is a candidate only if it clears every REQUIRED constraint:
 *   - **instruments (AND):** it charts every instrument the user marked required, and
 *   - **difficulties (AND):** if the user marked any tier required, the chart offers EVERY one of them
 *     on the coverage set — every required instrument (or, with no required instrument, some
 *     instrument). AND like instruments; the "either tier is fine" case is the ordered preference list.
 * PREFERRED instruments/difficulties are NOT filters — they only weigh {@link chartScore}, so a chart
 * is never dropped for merely lacking a preference.
 */
export const satisfiesRequired = (chart: ChartLike, settings: Settings): boolean => {
  const requiredInstruments = settings.instruments.filter((i) => i.required);
  if (
    !requiredInstruments.every((r) =>
      chart.instruments.some((i) => i.instrument === r.key),
    )
  )
    return false;

  const requiredDifficulties = [
    ...new Set(settings.difficulties.filter((d) => d.required).map((d) => d.key)),
  ];
  if (requiredDifficulties.length === 0) return true;
  const offersAllRequired = (inst: ChartLike["instruments"][number]): boolean =>
    requiredDifficulties.every((d) => inst.difficulties.includes(d));
  // Coverage: every required instrument must offer EVERY required tier (AND — like instruments; the
  // "either tier is fine" case is already the ordered preference list). With no required instrument,
  // some instrument must offer them all.
  return requiredInstruments.length > 0
    ? requiredInstruments.every((r) => {
        const inst = chart.instruments.find((i) => i.instrument === r.key);
        return inst != null && offersAllRequired(inst);
      })
    : chart.instruments.some(offersAllRequired);
};

/** Score tuple for a chart, higher = better, compared left→right. Exported for the row builder so
 *  the display + the pick share one ranking. */
export const chartScore = (chart: ChartLike, settings: Settings): number[] => {
  const priorityNames = settings.authorPriority.map((a) => a.name);
  const requiredAuthors = new Set(
    settings.authorPriority.filter((a) => a.required).map((a) => a.name),
  );
  const officialPriority = new Set(
    settings.authorPriority.filter((a) => a.official).map((a) => a.name),
  );
  const wantedKeys = settings.instruments.map((i) => i.key);
  // Primary author (position 0) is the strong signal — a priority author credited on someone else's
  // chart isn't a chart by them.
  const primaryAuthor = chart.authors[0];
  // Top signal: the chart is BY a required author (ANY of them) — its primary author is required.
  const requiredAuthor = primaryAuthor && requiredAuthors.has(primaryAuthor) ? 1 : 0;
  const authorIdx = primaryAuthor ? priorityNames.indexOf(primaryAuthor) : -1;
  const authorScore = authorIdx === -1 ? 0 : priorityNames.length - authorIdx;
  // Lower-weighted: a credited *official* priority author (anywhere) still means something.
  const officialCredited = chart.authors.some((n) => officialPriority.has(n)) ? 1 : 0;
  const wantedCount = wantedKeys.filter((k) =>
    chart.instruments.some((i) => i.instrument === k),
  ).length;
  // Preferred difficulty (soft, weighted): the highest-priority PREFERRED tier the chart covers — on
  // every required instrument, or any instrument when nothing is required. Rank score like authorScore
  // (list length − index), 0 when it covers none. Required tiers already gate candidacy above.
  const requiredKeys = settings.instruments.filter((i) => i.required).map((i) => i.key);
  const preferredDifficulties = settings.difficulties.map((d) => d.key);
  const coversDifficulty = (key: string): boolean =>
    requiredKeys.length > 0
      ? requiredKeys.every((k) =>
          chart.instruments.find((i) => i.instrument === k)?.difficulties.includes(key),
        )
      : chart.instruments.some((i) => i.difficulties.includes(key));
  let preferredDifficulty = 0;
  for (let idx = 0; idx < preferredDifficulties.length; idx++)
    if (coversDifficulty(preferredDifficulties[idx])) {
      preferredDifficulty = preferredDifficulties.length - idx;
      break;
    }
  return [
    requiredAuthor,
    authorScore,
    officialCredited,
    wantedCount,
    preferredDifficulty,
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
