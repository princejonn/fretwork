import type {
  Paginated,
  SearchRequest,
  SearchSong,
  SongChart,
  SongLinkDto,
} from "@fretwork/contract";
import type { IProteusSession } from "@lindorm/proteus";
import { groupBy, uniq } from "@lindorm/utils";
import {
  Album,
  Chart,
  ChartAuthor,
  ChartInstrument,
  Author,
  Difficulty,
  DrumType,
  Genre,
  Instrument,
  Setlist,
  SetlistRole,
  Song,
  SongLink,
  Variant,
} from "../../../proteus/postgres/entities/index.js";
import { embedUrl } from "../../../utils/embed-url.js";
import { artUrl, downloadUrl } from "../../../utils/media-url.js";
import { DISPLAY_PROVIDERS } from "../../../utils/providers.js";
import { buildChartFragment, songExistsFragment } from "./chart-fragment.js";
import { buildRelatedTextFragment } from "./related-text-fragment.js";
import { resolveSongOrder } from "./request-support.js";
import { buildSetlistFragment, type SetlistNode } from "./setlist-fragment.js";
import { buildSongWhere } from "./song-where.js";
import type { SqlFrag } from "./sql-fragment.js";

// Lookup maps, both directions. id->key hydrates the projection; key->id resolves
// filter values (the request speaks config keys; the DB stores lookup ids). Seed
// data is small + static, so load once.
type LookupMaps = {
  variant: Map<string, string>; // id -> key
  drumType: Map<string, string>; // id -> key
  instrument: Map<string, string>; // id -> key
  instrumentKeyToId: Map<string, string>;
  drumTypeKeyToId: Map<string, string>;
  difficultyKeyToId: Map<string, string>;
  setlistRoleKeyToId: Map<string, string>;
  setlistNodes: Map<string, SetlistNode>;
  setlistChildren: Map<string, SetlistNode[]>;
};
let lookupCache: LookupMaps | null = null;
let lookupCacheAt = 0;
// The seed lookups are static, but the setlist tree changes after a setlist
// rebuild; TTL the whole map so a long-running server picks up ingest changes
// (matches the source's ~1m read-cache horizon) instead of caching until restart.
const LOOKUP_TTL_MS = 60_000;

const loadLookups = async (source: IProteusSession): Promise<LookupMaps> => {
  if (lookupCache && Date.now() - lookupCacheAt < LOOKUP_TTL_MS) return lookupCache;
  const [variants, drumTypes, instruments, difficulties, setlistRoles, setlists] =
    await Promise.all([
      source.repository(Variant).find({}),
      source.repository(DrumType).find({}),
      source.repository(Instrument).find({}),
      source.repository(Difficulty).find({}),
      source.repository(SetlistRole).find({}),
      source.repository(Setlist).find({}),
    ]);
  const setlistNodes = new Map<string, SetlistNode>();
  const setlistChildren = new Map<string, SetlistNode[]>();
  for (const s of setlists) {
    const node = { id: s.id, parentId: s.parentId, roleId: s.roleId };
    setlistNodes.set(s.id, node);
    if (s.parentId) {
      const kids = setlistChildren.get(s.parentId) ?? [];
      kids.push(node);
      setlistChildren.set(s.parentId, kids);
    }
  }
  lookupCache = {
    variant: new Map(variants.map((v) => [v.id, v.key])),
    drumType: new Map(drumTypes.map((d) => [d.id, d.key])),
    instrument: new Map(instruments.map((i) => [i.id, i.key])),
    instrumentKeyToId: new Map(instruments.map((i) => [i.key, i.id])),
    drumTypeKeyToId: new Map(drumTypes.map((d) => [d.key, d.id])),
    difficultyKeyToId: new Map(difficulties.map((d) => [d.key, d.id])),
    setlistRoleKeyToId: new Map(setlistRoles.map((r) => [r.key, r.id])),
    setlistNodes,
    setlistChildren,
  };
  lookupCacheAt = Date.now();
  return lookupCache;
};

/** Wrap a raw fragment as a proteus SqlFragment for queryBuilder.whereRaw. */
const frag = (f: SqlFrag) => ({
  __brand: "SqlFragment" as const,
  sql: f.sql,
  params: f.params,
});

const toSongChart = (
  chart: Chart,
  authors: string[],
  official: boolean,
  instruments: SongChart["instruments"],
  lk: LookupMaps,
): SongChart => ({
  id: chart.id,
  enchorChartId: chart.enchorChartId,
  downloadUrl: downloadUrl(chart.md5, chart.hasVideoBackground),
  chartHash: chart.chartHash,
  icon: chart.icon,
  authors,
  official,
  instruments,
  source: chart.source,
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

/**
 * The unified search over Songs, projected to SearchSong with nested charts.
 * queryBuilder selects the Song page — a song-level predicate (text/query) plus a
 * chart-level EXISTS (instruments/flags/ranges/…) — then a fixed set of `$in`
 * batch loads fetch the page's charts + junctions + referenced names, assembled
 * in app (lookup keys, author names, flags). When a chart filter is active the
 * chart batch is filtered too, so charts[] + chartCount reflect only the matches.
 */
export const searchSongs = async (
  source: IProteusSession,
  req: SearchRequest,
): Promise<Paginated<SearchSong>> => {
  const { page, pageSize } = req;
  const order = resolveSongOrder(req) as Partial<Record<keyof Song, "ASC" | "DESC">>;

  const lk = await loadLookups(source);
  const chartKeys = {
    instrument: lk.instrumentKeyToId,
    drumType: lk.drumTypeKeyToId,
    difficulty: lk.difficultyKeyToId,
  };

  // Song page: song-level predicate + a chart-level EXISTS (when chart filters apply).
  let songQb = source.queryBuilder(Song).where(buildSongWhere(req));
  const songChartFilter = buildChartFragment(req, chartKeys, "c");
  if (songChartFilter)
    songQb = songQb.whereRaw(frag(songExistsFragment(songChartFilter)));
  const relatedText = buildRelatedTextFragment(req);
  if (relatedText) songQb = songQb.whereRaw(frag(relatedText));
  const setlistFrag = buildSetlistFragment(
    req,
    lk.setlistNodes,
    lk.setlistChildren,
    lk.setlistRoleKeyToId,
  );
  if (setlistFrag) songQb = songQb.whereRaw(frag(setlistFrag));

  const [songs, total] = await songQb
    .orderBy(order)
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

  const songIds = songs.map((s) => s.id);

  // Charts for the page. When a chart filter is active, load only the matching
  // charts (same predicate, t0 alias) so charts[] + chartCount reflect matches —
  // that needs the raw fragment, so qb. Otherwise it's a plain $in → repository
  // (cached). The junction/name loads below are all plain $in → repository too.
  const chartMatchFilter = buildChartFragment(req, chartKeys, "t0");
  const charts = chartMatchFilter
    ? await source
        .queryBuilder(Chart)
        .where({ songId: { $in: songIds } })
        .whereRaw(frag(chartMatchFilter))
        .getMany()
    : await source.repository(Chart).find({ songId: { $in: songIds } });
  const chartIds = charts.map((c) => c.id);

  const [chartAuthors, chartInstruments] = await Promise.all([
    chartIds.length
      ? source.repository(ChartAuthor).find({ chartId: { $in: chartIds } })
      : [],
    chartIds.length
      ? source.repository(ChartInstrument).find({ chartId: { $in: chartIds } })
      : [],
  ]);

  const nonNull = (v: string | null): v is string => v != null;
  const albumIds = uniq<string>(songs.map((s) => s.albumId).filter(nonNull));
  const genreIds = uniq<string>(songs.map((s) => s.genreId).filter(nonNull));
  const authorIds = uniq<string>(chartAuthors.map((cc) => cc.authorId));

  const [albums, genres, authors, songLinks] = await Promise.all([
    albumIds.length ? source.repository(Album).find({ id: { $in: albumIds } }) : [],
    genreIds.length ? source.repository(Genre).find({ id: { $in: genreIds } }) : [],
    authorIds.length ? source.repository(Author).find({ id: { $in: authorIds } }) : [],
    songIds.length
      ? source.repository(SongLink).find({
          songId: { $in: songIds },
          status: "matched",
          provider: { $in: [...DISPLAY_PROVIDERS] },
        })
      : [],
  ]);
  const albumName = new Map(albums.map((a) => [a.id, a.name]));
  const genreName = new Map(genres.map((g) => [g.id, g.name]));
  const authorName = new Map(authors.map((c) => [c.id, c.name]));
  const authorOfficial = new Map(authors.map((c) => [c.id, c.isOfficial]));

  // Matched external-service links per song (direct: Deezer/Apple/iTunes; via Odesli: Tidal/
  // Spotify/YouTube/Napster/SoundCloud), with computed embeds where a provider offers one.
  const linksBySong = new Map<string, SongLinkDto[]>();
  for (const link of songLinks) {
    if (!link.url) continue;
    const arr = linksBySong.get(link.songId) ?? [];
    arr.push({
      provider: link.provider,
      url: link.url,
      embedUrl: embedUrl(link),
      previewUrl: link.previewUrl,
    });
    linksBySong.set(link.songId, arr);
  }

  // author names per chart, in credited order; + charts with any official studio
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
        authorsByChart.get(chart.id) ?? [],
        officialCharts.has(chart.id),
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
      artUrl: artUrl(song.albumArtMd5),
      chartCount: songCharts.length, // = matching; equals totalCharts until filters land
      totalCharts: song.chartCount,
      setlists: [],
      charts: songCharts,
      links: linksBySong.get(song.id) ?? [],
    };
  });

  return { data, total, page, pageSize, totalPages, hasMore: page * pageSize < total };
};
