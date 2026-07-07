import { ISSUE_SEVERITY_BY_CODE, type SongCardChart } from "@fretwork/contract";
import type { IProteusSession } from "@lindorm/proteus";
import { uniq } from "@lindorm/utils";
import {
  Author,
  Chart,
  ChartAuthor,
  ChartInstrument,
  ChartIssue,
  SongLink,
} from "../../proteus/postgres/entities/index.js";
import { loadLookups } from "../search/queries/project-songs.js";

export interface SongCardData {
  /** songId → its narrow charts (for the card's settings-based instrument pick). */
  chartsBySong: Map<string, SongCardChart[]>;
  /** songIds that have a playable 30s preview. */
  hasPreview: Set<string>;
}

/**
 * Load the "song-narrow-info" every LIST endpoint needs to render a full song card: the narrow
 * per-chart data ({@link SongCardChart}) so the client can pick the auto-download chart + show its
 * instruments, plus a `hasPreview` flag. Batched `$in` loads — a handful of queries regardless of
 * page size. The full chart detail stays on `/v1/songs/:id`.
 */
export const loadSongCardData = async (
  source: IProteusSession,
  songIds: string[],
): Promise<SongCardData> => {
  if (songIds.length === 0) return { chartsBySong: new Map(), hasPreview: new Set() };

  const lk = await loadLookups(source);
  const charts = await source.repository(Chart).find({ songId: { $in: songIds } });
  const chartIds = charts.map((c) => c.id);

  const [chartInstruments, chartAuthors, chartIssues, songLinks] = await Promise.all([
    chartIds.length
      ? source.repository(ChartInstrument).find({ chartId: { $in: chartIds } })
      : [],
    chartIds.length
      ? source.repository(ChartAuthor).find({ chartId: { $in: chartIds } })
      : [],
    chartIds.length
      ? source.repository(ChartIssue).find({ chartId: { $in: chartIds } })
      : [],
    source.repository(SongLink).find({ songId: { $in: songIds }, status: "matched" }),
  ]);

  const authorIds = uniq<string>(chartAuthors.map((cc) => cc.authorId));
  const authors = authorIds.length
    ? await source.repository(Author).find({ id: { $in: authorIds } })
    : [];
  const authorName = new Map(authors.map((a) => [a.id, a.name]));
  const authorOfficial = new Map(authors.map((a) => [a.id, a.isOfficial]));

  const instrumentsByChart = new Map<string, { instrument: string }[]>();
  for (const ci of chartInstruments) {
    const key = lk.instrument.get(ci.instrumentId);
    if (!key) continue;
    const arr = instrumentsByChart.get(ci.chartId) ?? [];
    arr.push({ instrument: key });
    instrumentsByChart.set(ci.chartId, arr);
  }

  const authorsByChart = new Map<string, string[]>();
  const officialCharts = new Set<string>();
  for (const cc of [...chartAuthors].sort((a, b) => a.position - b.position)) {
    if (authorOfficial.get(cc.authorId)) officialCharts.add(cc.chartId);
    const name = authorName.get(cc.authorId);
    if (!name) continue;
    const arr = authorsByChart.get(cc.chartId) ?? [];
    arr.push(name);
    authorsByChart.set(cc.chartId, arr);
  }

  const issuesByChart = new Map<string, SongCardChart["issues"]>();
  for (const ci of chartIssues) {
    const arr = issuesByChart.get(ci.chartId) ?? [];
    arr.push({ severity: ISSUE_SEVERITY_BY_CODE[ci.code] ?? "info", count: ci.count });
    issuesByChart.set(ci.chartId, arr);
  }

  const chartsBySong = new Map<string, SongCardChart[]>();
  for (const chart of charts) {
    const arr = chartsBySong.get(chart.songId) ?? [];
    arr.push({
      instruments: instrumentsByChart.get(chart.id) ?? [],
      authors: authorsByChart.get(chart.id) ?? [],
      official: officialCharts.has(chart.id),
      issues: issuesByChart.get(chart.id) ?? [],
    });
    chartsBySong.set(chart.songId, arr);
  }

  const hasPreview = new Set<string>();
  for (const link of songLinks) if (link.previewUrl) hasPreview.add(link.songId);

  return { chartsBySong, hasPreview };
};
