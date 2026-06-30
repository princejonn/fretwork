import type { Paginated, SearchRequest, SearchSong, SongChart } from "@fretwork/contract";
import type { IProteusSession } from "@lindorm/proteus";
import {
  Album,
  Chart,
  ChartCharter,
  ChartInstrument,
  Charter,
  DrumType,
  Genre,
  Instrument,
  Song,
  Variant,
} from "../../proteus/postgres/entities/index.js";
import { buildSongWhere } from "./search-filters.js";

// Lookup id -> machine key maps. Seed data is small + static, so load once.
type LookupMaps = {
  variant: Map<string, string>;
  drumType: Map<string, string>;
  instrument: Map<string, string>;
};
let lookupCache: LookupMaps | null = null;

const loadLookups = async (source: IProteusSession): Promise<LookupMaps> => {
  if (lookupCache) return lookupCache;
  const [variants, drumTypes, instruments] = await Promise.all([
    source.repository(Variant).find({}),
    source.repository(DrumType).find({}),
    source.repository(Instrument).find({}),
  ]);
  lookupCache = {
    variant: new Map(variants.map((v) => [v.id, v.key])),
    drumType: new Map(drumTypes.map((d) => [d.id, d.key])),
    instrument: new Map(instruments.map((i) => [i.id, i.key])),
  };
  return lookupCache;
};

/** Game a chart ports from, derived from its icon. TODO: real icon->game map. */
const iconToSource = (icon: string | null): string => icon ?? "Other";

const toSongChart = (
  chart: Chart,
  charters: string[],
  instruments: SongChart["instruments"],
  lk: LookupMaps,
): SongChart => ({
  id: chart.id,
  enchorChartId: chart.enchorChartId,
  md5: chart.md5,
  chartHash: chart.chartHash,
  albumArtMd5: chart.albumArtMd5,
  icon: chart.icon,
  charters,
  instruments,
  source: iconToSource(chart.icon),
  variant: lk.variant.get(chart.variantId) ?? chart.variantId,
  drumType: chart.drumTypeId ? (lk.drumType.get(chart.drumTypeId) ?? null) : null,
  drumsReviewed: chart.drumsReviewed,
  lengthSec: chart.lengthSec,
  yearNum: chart.yearNum,
  avgNps: chart.avgNps,
  maxNps: chart.maxNps,
  flags: {
    hasSoloSections: chart.hasSoloSections,
    hasForcedNotes: chart.hasForcedNotes,
    hasOpenNotes: chart.hasOpenNotes,
    hasTapNotes: chart.hasTapNotes,
    hasLyrics: chart.hasLyrics,
    hasVocals: chart.hasVocals,
    hasFlexLanes: chart.hasFlexLanes,
    has2xKick: chart.has2xKick,
    hasIssues: chart.hasIssues,
    hasVideoBackground: chart.hasVideoBackground,
    modchart: chart.modchart,
  },
  modifiedAt: chart.modifiedAt.toISOString(),
  versions: [],
});

const uniq = <T>(values: Array<T | null | undefined>): T[] => [
  ...new Set(values.filter((v): v is T => v != null)),
];

const groupBy = <T, K>(items: T[], key: (item: T) => K): Map<K, T[]> => {
  const map = new Map<K, T[]>();
  for (const item of items) {
    const k = key(item);
    const arr = map.get(k);
    if (arr) arr.push(item);
    else map.set(k, [item]);
  }
  return map;
};

/**
 * The unified search over Songs, projected to SearchSong with nested charts.
 * queryBuilder selects the Song page (filters/sort/pagination), then a fixed set
 * of `$in` batch loads fetch the page's charts + junctions + referenced names,
 * which we assemble in app (resolving lookup keys, charter names, flags).
 *
 * STEP 1: projection only — default popularity sort, no filters yet.
 */
export const searchSongs = async (
  source: IProteusSession,
  req: SearchRequest,
): Promise<Paginated<SearchSong>> => {
  const { page, pageSize } = req;

  const [songs, total] = await source
    .queryBuilder(Song)
    .where(buildSongWhere(req))
    .orderBy({ chartCount: "DESC" })
    .skip((page - 1) * pageSize)
    .take(pageSize)
    .getManyAndCount();

  const totalPages = Math.ceil(total / pageSize);
  const empty: Paginated<SearchSong> = {
    data: [],
    total,
    page,
    pageSize,
    totalPages,
    hasMore: false,
  };
  if (songs.length === 0) return empty;

  const lk = await loadLookups(source);
  const songIds = songs.map((s) => s.id);

  const charts = await source
    .queryBuilder(Chart)
    .where({ songId: { $in: songIds } })
    .getMany();
  const chartIds = charts.map((c) => c.id);

  const [chartCharters, chartInstruments] = await Promise.all([
    chartIds.length
      ? source
          .queryBuilder(ChartCharter)
          .where({ chartId: { $in: chartIds } })
          .getMany()
      : [],
    chartIds.length
      ? source
          .queryBuilder(ChartInstrument)
          .where({ chartId: { $in: chartIds } })
          .getMany()
      : [],
  ]);

  const albumIds = uniq(songs.map((s) => s.albumId));
  const genreIds = uniq(songs.map((s) => s.genreId));
  const charterIds = uniq(chartCharters.map((cc) => cc.charterId));

  const [albums, genres, charters] = await Promise.all([
    albumIds.length
      ? source
          .queryBuilder(Album)
          .where({ id: { $in: albumIds } })
          .getMany()
      : [],
    genreIds.length
      ? source
          .queryBuilder(Genre)
          .where({ id: { $in: genreIds } })
          .getMany()
      : [],
    charterIds.length
      ? source
          .queryBuilder(Charter)
          .where({ id: { $in: charterIds } })
          .getMany()
      : [],
  ]);
  const albumName = new Map(albums.map((a) => [a.id, a.name]));
  const genreName = new Map(genres.map((g) => [g.id, g.name]));
  const charterName = new Map(charters.map((c) => [c.id, c.name]));

  // charter names per chart, in credited order
  const chartersByChart = new Map<string, string[]>();
  for (const cc of [...chartCharters].sort((a, b) => a.position - b.position)) {
    const name = charterName.get(cc.charterId);
    if (!name) continue;
    const arr = chartersByChart.get(cc.chartId) ?? [];
    arr.push(name);
    chartersByChart.set(cc.chartId, arr);
  }

  const instrumentsByChart = new Map<string, SongChart["instruments"]>();
  for (const ci of chartInstruments) {
    const key = lk.instrument.get(ci.instrumentId);
    if (!key) continue;
    const arr = instrumentsByChart.get(ci.chartId) ?? [];
    arr.push({ instrument: key, rating: ci.rating });
    instrumentsByChart.set(ci.chartId, arr);
  }

  const chartsBySong = groupBy(charts, (c) => c.songId);

  const data: SearchSong[] = songs.map((song) => {
    const songCharts = (chartsBySong.get(song.id) ?? []).map((chart) =>
      toSongChart(
        chart,
        chartersByChart.get(chart.id) ?? [],
        instrumentsByChart.get(chart.id) ?? [],
        lk,
      ),
    );
    return {
      songKey: song.songKey,
      name: song.name,
      artist: song.artistCredit,
      album: song.albumId ? (albumName.get(song.albumId) ?? null) : null,
      year: song.year,
      genre: song.genreId ? (genreName.get(song.genreId) ?? null) : null,
      albumArtMd5: song.albumArtMd5,
      chartCount: songCharts.length, // = matching; equals totalCharts until filters land
      totalCharts: song.chartCount,
      setlists: [],
      charts: songCharts,
    };
  });

  return { data, total, page, pageSize, totalPages, hasMore: page * pageSize < total };
};
