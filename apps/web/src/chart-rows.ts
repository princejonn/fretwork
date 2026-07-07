import type { SongChart } from "@fretwork/contract";
import {
  type ChartLike,
  type Settings,
  pickBestChart,
  satisfiesRequired,
} from "@fretwork/platform";
import type { ChartTableRow, SongCardInstrument } from "@fretwork/ui";

/** Minimal instrument config (label + icon) keyed by instrument key, from `/v1/config`. */
export type InstrumentInfo = { label: string; iconUrl: string | null };

/**
 * The instruments a user would GET by downloading this song — the charted instruments of the chart
 * we'd auto-pick ({@link pickBestChart}), resolved to icons and tiered green (required) / purple
 * (wanted) like the chart table. Empty when no chart satisfies the required instruments. Powers the
 * song card's "here's what you get" row.
 */
export const downloadInstruments = <T extends ChartLike>(
  charts: T[],
  settings: Settings,
  instruments: Map<string, InstrumentInfo>,
): SongCardInstrument[] => {
  const best = pickBestChart(charts, settings);
  if (!best) return [];
  const requiredKeys = new Set(
    settings.instruments.filter((i) => i.required).map((i) => i.key),
  );
  const wantedKeys = new Set(settings.instruments.map((i) => i.key));
  return best.instruments.map((i) => ({
    key: i.instrument,
    iconUrl: instruments.get(i.instrument)?.iconUrl ?? null,
    label: instruments.get(i.instrument)?.label ?? i.instrument,
    highlight: requiredKeys.has(i.instrument)
      ? ("match" as const)
      : wantedKeys.has(i.instrument)
        ? ("preferred" as const)
        : undefined,
  }));
};

/**
 * Turn a song's charts into {@link ChartTableRow}s under the user's settings.
 *
 * - **Filter**: drop charts missing any *required* instrument.
 * - **Instrument tier**: green ring for a *required* instrument, purple for one merely on the
 *   user's list (not required).
 * - **Author tier**: only the chart's **primary** author (position 0) can highlight — green for the
 *   #0 author (`authorPriority[0]`), purple for a lower-priority one. A priority author credited on
 *   someone else's chart (e.g. "Community, Neversoft") is not a match, so it stays plain.
 * - **Pin (one chart)**: mark the single chart we'd auto-download — {@link pickBestChart}, the
 *   shared ranking, so the "Pinned" section and a download action agree. Only pinned when there's
 *   more than one candidate (nothing to prefer a lone chart over).
 *
 * Rows stay in the API's order; the ChartTable lifts the pinned one into its "Pinned" section.
 */
export const buildChartRows = (
  charts: SongChart[],
  settings: Settings,
  instruments: Map<string, InstrumentInfo>,
): ChartTableRow[] => {
  const requiredKeys = new Set(
    settings.instruments.filter((i) => i.required).map((i) => i.key),
  );
  const wantedKeys = new Set(settings.instruments.map((i) => i.key));
  const priorityNames = new Set(settings.authorPriority.map((a) => a.name));
  const topAuthor = settings.authorPriority[0]?.name ?? null;

  const candidates = charts.filter((c) => satisfiesRequired(c, settings));
  const pinnedId = candidates.length > 1 ? pickBestChart(candidates, settings)?.id : null;

  return candidates.map((chart) => ({
    id: chart.id,
    source: chart.source,
    authors: (chart.authors.length ? chart.authors : [chart.variant]).map((name, i) => ({
      name,
      // Only the primary author (position 0) of a real author list can carry a tier.
      highlight:
        i !== 0 || chart.authors.length === 0
          ? undefined
          : topAuthor != null && name === topAuthor
            ? ("match" as const)
            : priorityNames.has(name)
              ? ("preferred" as const)
              : undefined,
    })),
    instruments: chart.instruments.map((i) => ({
      key: i.instrument,
      iconUrl: instruments.get(i.instrument)?.iconUrl ?? null,
      label: instruments.get(i.instrument)?.label ?? i.instrument,
      highlight: requiredKeys.has(i.instrument)
        ? ("match" as const)
        : wantedKeys.has(i.instrument)
          ? ("preferred" as const)
          : undefined,
    })),
    issues: chart.issues.map((iss) => ({
      code: iss.code,
      count: iss.count,
      severity: iss.severity,
    })),
    highlighted: chart.id === pinnedId,
  }));
};
