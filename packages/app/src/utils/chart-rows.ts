import { orderDifficulties, type SongChart } from "@fretwork/contract";
import {
  type ChartLike,
  type Settings,
  pickBestChart,
  satisfiesRequired,
} from "@fretwork/platform";
import type { ChartTableRow, SongCardAuthor, SongCardInstrument } from "@fretwork/ui";

/** Minimal instrument config (label + icon) keyed by instrument key, from `/v1/config`. */
export type InstrumentInfo = { label: string; iconUrl: string | null };

/** What a song card shows for the chart we'd auto-download: its instruments (tiered), the difficulty
 *  tiers it covers (union across instruments, canonical order — the "EMHX" badge), and its author. */
export interface SongCardChartData {
  instruments: SongCardInstrument[];
  /** Difficulty tier keys the picked chart charts, aggregated across its instruments (E→M→H→X). */
  difficulty: string[];
  /** The picked chart's author (primary + full credit) — present ONLY when the primary author is one
   *  of the user's preferred authors (else undefined, to keep the card quiet). */
  author?: SongCardAuthor;
}

/**
 * The card data for the chart a user would GET by downloading this song — the auto-picked chart
 * ({@link pickBestChart})'s charted instruments (resolved to icons, tiered green=required /
 * purple=wanted like the chart table) plus its difficulty coverage (union of tiers across its
 * instruments). Empty when no chart satisfies the required instruments+difficulties. Powers the song
 * card's "here's what you get" row + difficulty badge.
 */
export const downloadCardChart = <T extends ChartLike>(
  charts: T[],
  settings: Settings,
  instruments: Map<string, InstrumentInfo>,
): SongCardChartData => {
  const best = pickBestChart(charts, settings);
  if (!best) return { instruments: [], difficulty: [] };
  const requiredKeys = new Set(
    settings.instruments.filter((i) => i.required).map((i) => i.key),
  );
  const wantedKeys = new Set(settings.instruments.map((i) => i.key));
  return {
    instruments: best.instruments.map((i) => ({
      key: i.instrument,
      iconUrl: instruments.get(i.instrument)?.iconUrl ?? null,
      label: instruments.get(i.instrument)?.label ?? i.instrument,
      highlight: requiredKeys.has(i.instrument)
        ? ("match" as const)
        : wantedKeys.has(i.instrument)
          ? ("preferred" as const)
          : undefined,
      difficulties: i.difficulties,
      rating: i.rating ?? null,
    })),
    difficulty: badgeDifficulty(best, requiredKeys),
    author: cardAuthor(best, settings),
  };
};

/**
 * The picked chart's author for the card's featured-author line — but ONLY when its **primary** author
 * (position 0) is one of the user's preferred authors (`authorPriority`). Otherwise undefined, so the
 * card stays quiet: we surface the author just when it's a match worth flagging. Carries the display
 * name + the full credit list (for the popover). Undefined too when the chart has no author.
 */
const cardAuthor = (chart: ChartLike, settings: Settings): SongCardAuthor | undefined => {
  const primary = chart.authors[0];
  if (!primary) return undefined;
  const preferred = new Set(settings.authorPriority.map((a) => a.name));
  if (!preferred.has(primary)) return undefined;
  return { name: primary, authors: chart.authors };
};

/**
 * The aggregate difficulty-badge tiers for a chart — the union of its instruments' charted tiers
 * (canonical order). Only computed when the user has a *required* instrument to calculate against
 * (the badge answers "what can I play on my instrument?"); with no required instrument it's `[]`, so
 * the card row / chart-table hides the badge. The per-instrument breakdown always rides the popover.
 */
const badgeDifficulty = (chart: ChartLike, requiredKeys: Set<string>): string[] =>
  requiredKeys.size === 0
    ? []
    : orderDifficulties([...new Set(chart.instruments.flatMap((i) => i.difficulties))]);

/** The charts a song has, split for the four ChartTable sections: `rows` = the visible charts (a
 *  chart satisfying your settings OR one you have installed — installed charts are never hidden);
 *  `hidden` = the ones the required filter drops AND you don't own (behind the "N hidden charts" bar).
 *  Same row mapping for both. The ChartTable derives Downloaded / Pinned / All from the `rows` flags. */
export interface ChartRows {
  rows: ChartTableRow[];
  hidden: ChartTableRow[];
}

/**
 * Turn a song's charts into {@link ChartTableRow}s under the user's settings, split into the visible
 * set + the ones the required filter hides. The ChartTable groups the visible set into four sections,
 * top to bottom: **Downloaded → Pinned → All charts → Hidden** (priority Downloaded > Pinned > All >
 * Hidden — "Downloaded wins", an installed chart shows under Downloaded even if it's the best pick).
 *
 * - **Filter ({@link satisfiesRequired})**: a chart is visible if it clears every required constraint
 *   (instruments + their tiers + author) **or is installed** — an installed/downloaded chart is
 *   NEVER hidden, even when it fails the required filter. Everything else goes to `hidden` (behind the
 *   collapsible bar).
 * - **Instrument tier**: green ring for a *required* instrument, purple for one merely on the
 *   user's list (not required).
 * - **Author tier**: only the chart's **primary** author (position 0) can highlight — green for the
 *   #0 author (`authorPriority[0]`), purple for a lower-priority one. A priority author credited on
 *   someone else's chart (e.g. "Community, Neversoft") is not a match, so it stays plain.
 * - **Pin (one chart)**: mark the single chart we'd auto-download — {@link pickBestChart}, the
 *   shared ranking, so the "Pinned" section and a download action agree. Picked from the REQUIRED
 *   candidates only (an installed chart that fails the filter can't become "best"), and only when
 *   there's more than one candidate (nothing to prefer a lone chart over). The pin is suppressed on
 *   an installed chart so it shows only under Downloaded, never doubled into Pinned.
 *
 * Rows stay in the API's order; the ChartTable lifts installed/pinned rows into their sections.
 */
export const buildChartRows = (
  charts: SongChart[],
  settings: Settings,
  instruments: Map<string, InstrumentInfo>,
  isChartInstalled: (chart: SongChart) => boolean = () => false,
): ChartRows => {
  const requiredKeys = new Set(
    settings.instruments.filter((i) => i.required).map((i) => i.key),
  );
  const wantedKeys = new Set(settings.instruments.map((i) => i.key));
  const priorityNames = new Set(settings.authorPriority.map((a) => a.name));
  const topAuthor = settings.authorPriority[0]?.name ?? null;

  // Visible = satisfies the required filter OR is installed (an owned chart is never hidden). The pin
  // is chosen from the REQUIRED candidates only, so an installed chart failing the filter can't win.
  const requiredCandidates = charts.filter((c) => satisfiesRequired(c, settings));
  const candidates = charts.filter(
    (c) => satisfiesRequired(c, settings) || isChartInstalled(c),
  );
  const candidateIds = new Set(candidates.map((c) => c.id));
  const pinnedId =
    requiredCandidates.length > 1
      ? (pickBestChart(requiredCandidates, settings)?.id ?? null)
      : null;

  const toRow = (chart: SongChart): ChartTableRow => {
    const installed = isChartInstalled(chart);
    return {
      id: chart.id,
      source: chart.source,
      authors: (chart.authors.length ? chart.authors : [chart.variant]).map(
        (name, i) => ({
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
        }),
      ),
      instruments: chart.instruments.map((i) => ({
        key: i.instrument,
        iconUrl: instruments.get(i.instrument)?.iconUrl ?? null,
        label: instruments.get(i.instrument)?.label ?? i.instrument,
        highlight: requiredKeys.has(i.instrument)
          ? ("match" as const)
          : wantedKeys.has(i.instrument)
            ? ("preferred" as const)
            : undefined,
        difficulties: i.difficulties,
        rating: i.rating ?? null,
      })),
      difficulties: badgeDifficulty(chart, requiredKeys),
      issues: chart.issues.map((iss) => ({
        code: iss.code,
        count: iss.count,
        severity: iss.severity,
      })),
      // Suppress the pin on an installed chart: it belongs under Downloaded, never doubled into Pinned.
      highlighted: !installed && chart.id === pinnedId,
      installed,
    };
  };

  return {
    rows: candidates.map(toRow),
    hidden: charts.filter((c) => !candidateIds.has(c.id)).map(toRow),
  };
};
