import { chartFingerprint } from "@fretwork/core";
import type { Chart, ChartDifficulty } from "../proteus/postgres/entities/index.js";

/**
 * Build the version- and rename-proof content fingerprint for each chart (see `@fretwork/core`
 * `chartFingerprint`) — keyed on the per-tier note counts + peak NPS, the audio length, and the
 * instrument set. The desktop scanner builds the SAME key from a local Clone Hero chart, so an
 * installed chart matches by set membership even after Bridge renames its song.ini. Returns a
 * `chartId -> contentKey` map.
 *
 * Prefers the stored `Chart.contentKey` (computed once at load time); recomputes only for pre-column
 * rows where it's still null (a one-time fallback until the backfill runs). The recompute takes the
 * instrument set from `instrumentKeysByChart` — the caller's resolved `ChartInstrument` keys (source of
 * truth, matching the scanner's `notesData.instruments`), not the denormalized facet — and coerces
 * `maxNps` to `0` when a tier's peak is absent (the scanner mirrors this), so the two sides agree.
 */
export const contentKeysByChart = (
  charts: Chart[],
  chartDifficulties: ChartDifficulty[],
  instrumentKeysByChart: Map<string, string[]>,
): Map<string, string> => {
  const tiersByChart = new Map<string, { noteCount: number; maxNps: number }[]>();
  for (const cd of chartDifficulties) {
    const arr = tiersByChart.get(cd.chartId) ?? [];
    arr.push({ noteCount: cd.noteCount, maxNps: cd.maxNps ?? 0 });
    tiersByChart.set(cd.chartId, arr);
  }
  const out = new Map<string, string>();
  for (const chart of charts) {
    out.set(
      chart.id,
      chart.contentKey ??
        chartFingerprint({
          tiers: tiersByChart.get(chart.id) ?? [],
          lengthSec: chart.lengthSec,
          instruments: instrumentKeysByChart.get(chart.id) ?? [],
        }),
    );
  }
  return out;
};
