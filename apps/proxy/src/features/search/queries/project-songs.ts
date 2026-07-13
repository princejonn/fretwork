import { ISSUE_SEVERITY_BY_CODE, orderDifficulties } from "@fretwork/contract";
import type {
  SearchSong,
  SongCardChart,
  SongChart,
  SongDetail,
  SongLinkDto,
} from "@fretwork/contract";
import type { IProteusSession } from "@lindorm/proteus";
import { groupBy, uniq } from "@lindorm/utils";
import {
  Album,
  Artist,
  Author,
  Chart,
  ChartAuthor,
  ChartDifficulty,
  ChartInstrument,
  ChartIssue,
  Difficulty,
  DrumType,
  Genre,
  Instrument,
  Setlist,
  SetlistRole,
  SetlistSong,
  SongLink,
  Variant,
} from "../../../proteus/postgres/entities/index.js";
import type { Song } from "../../../proteus/postgres/entities/index.js";
import { contentKeysByChart } from "../../../utils/chart-content-key.js";
import { embedUrl } from "../../../utils/embed-url.js";
import { videoDownloadUrl } from "../../../utils/media-url.js";
import { DISPLAY_PROVIDERS } from "../../../utils/providers.js";
import { fetchCoverTiles } from "../../../utils/setlist-cover-tiles.js";
import type { SetlistNode } from "./setlist-fragment.js";
import type { SqlFrag } from "./sql-fragment.js";

// Lookup maps, both directions. id->key hydrates the projection; key->id resolves
// filter values (the request speaks config keys; the DB stores lookup ids). Seed
// data is small + static, so load once.
export type LookupMaps = {
  variant: Map<string, string>; // id -> key
  drumType: Map<string, string>; // id -> key
  instrument: Map<string, string>; // id -> key
  difficulty: Map<string, string>; // id -> key
  instrumentKeyToId: Map<string, string>;
  drumTypeKeyToId: Map<string, string>;
  difficultyKeyToId: Map<string, string>;
  setlistRoleKeyToId: Map<string, string>;
  setlistRole: Map<string, string>; // id -> key (for a song's setlist-membership role)
  setlistNodes: Map<string, SetlistNode>;
  setlistChildren: Map<string, SetlistNode[]>;
};
let lookupCache: LookupMaps | null = null;
let lookupCacheAt = 0;
// The seed lookups are static, but the setlist tree changes after a setlist
// rebuild; TTL the whole map so a long-running server picks up ingest changes
// (matches the source's ~1m read-cache horizon) instead of caching until restart.
const LOOKUP_TTL_MS = 60_000;

export const loadLookups = async (source: IProteusSession): Promise<LookupMaps> => {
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
    difficulty: new Map(difficulties.map((d) => [d.id, d.key])),
    instrumentKeyToId: new Map(instruments.map((i) => [i.key, i.id])),
    drumTypeKeyToId: new Map(drumTypes.map((d) => [d.key, d.id])),
    difficultyKeyToId: new Map(difficulties.map((d) => [d.key, d.id])),
    setlistRoleKeyToId: new Map(setlistRoles.map((r) => [r.key, r.id])),
    setlistRole: new Map(setlistRoles.map((r) => [r.id, r.key])),
    setlistNodes,
    setlistChildren,
  };
  lookupCacheAt = Date.now();
  return lookupCache;
};

/** Wrap a raw fragment as a proteus SqlFragment for queryBuilder.whereRaw. */
export const frag = (f: SqlFrag) => ({
  __brand: "SqlFragment" as const,
  sql: f.sql,
  params: f.params,
});

const toSongChart = (
  chart: Chart,
  authors: string[],
  official: boolean,
  instruments: SongChart["instruments"],
  issues: SongChart["issues"],
  contentKey: string,
  lk: LookupMaps,
): SongChart => ({
  id: chart.id,
  enchorChartId: chart.enchorChartId,
  downloadUrl: chart.downloadUrl,
  // Derived, not stored: `Chart.downloadUrl` was baked to the `_novideo` variant at ingest, so the
  // with-video URL is computed from md5 + the flag (no migration, and the proxy still owns the URL).
  videoDownloadUrl: videoDownloadUrl(chart.md5, chart.hasVideoBackground),
  md5: chart.md5,
  contentKey,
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
    hasVideoBackground: chart.hasVideoBackground,
    modchart: chart.modchart,
  },
  issueCount: chart.issueCount,
  issues,
  modifiedAt: chart.modifiedAt.toISOString(),
});

/** The NARROW per-chart shape a search result card needs (matches the browse lists) — just the fields
 *  the client's settings-based chart pick + instrument row read. Issues collapse to severity counts
 *  (the pick's tiebreak); the full breakdown + download surface stay on song detail. */
const toCardChart = (
  authors: string[],
  official: boolean,
  instruments: SongCardChart["instruments"],
  issues: SongCardChart["issues"],
  contentKey: string,
): SongCardChart => ({ instruments, authors, official, issues, contentKey });

/**
 * Project a set of Songs with nested charts, links, and names — the shared song-level shape for both
 * search results and a single-song detail. `mode` picks the chart shape: `"search"` attaches the
 * NARROW card chart ({@link SongCardChart} — instruments + authors + issue severity counts, like the
 * browse lists) to keep the results page tight; `"detail"` attaches the FULL {@link SongChart}
 * (download urls, flags, nps, full issue breakdown) — the client's download surface.
 * `chartMatchFilter` (a chart-level SqlFrag, or null) limits which charts are attached: search passes
 * its active chart filter so `charts[]`/`chartCount` reflect matches; detail passes null to attach
 * every chart. A fixed set of `$in` batch loads keeps it to a handful of queries regardless of song
 * count.
 */
export async function projectSongs(
  source: IProteusSession,
  songs: Song[],
  lk: LookupMaps,
  chartMatchFilter: SqlFrag | null,
  mode: "search",
): Promise<SearchSong[]>;
export async function projectSongs(
  source: IProteusSession,
  songs: Song[],
  lk: LookupMaps,
  chartMatchFilter: SqlFrag | null,
  mode: "detail",
): Promise<SongDetail[]>;
export async function projectSongs(
  source: IProteusSession,
  songs: Song[],
  lk: LookupMaps,
  chartMatchFilter: SqlFrag | null,
  mode: "search" | "detail",
): Promise<(SearchSong | SongDetail)[]> {
  if (songs.length === 0) return [];
  const songIds = songs.map((s) => s.id);

  const charts = chartMatchFilter
    ? await source
        .queryBuilder(Chart)
        .where({ songId: { $in: songIds } })
        .whereRaw(frag(chartMatchFilter))
        .getMany()
    : await source.repository(Chart).find({ songId: { $in: songIds } });
  const chartIds = charts.map((c) => c.id);

  const [chartAuthors, chartInstruments, chartDifficulties, chartIssues] =
    await Promise.all([
      chartIds.length
        ? source.repository(ChartAuthor).find({ chartId: { $in: chartIds } })
        : [],
      chartIds.length
        ? source.repository(ChartInstrument).find({ chartId: { $in: chartIds } })
        : [],
      chartIds.length
        ? source.repository(ChartDifficulty).find({ chartId: { $in: chartIds } })
        : [],
      // Both modes need issues: detail serves the full per-code breakdown, search collapses them to
      // severity counts for the client pick's tiebreak (same as the browse lists).
      chartIds.length
        ? source.repository(ChartIssue).find({ chartId: { $in: chartIds } })
        : [],
    ]);

  const nonNull = (v: string | null): v is string => v != null;
  const albumIds = uniq<string>(songs.map((s) => s.albumId).filter(nonNull));
  const genreIds = uniq<string>(songs.map((s) => s.genreId).filter(nonNull));
  const artistIds = uniq<string>(songs.map((s) => s.artistId).filter(nonNull));
  const authorIds = uniq<string>(chartAuthors.map((cc) => cc.authorId));

  const [albums, genres, artists, authors, songLinks] = await Promise.all([
    albumIds.length ? source.repository(Album).find({ id: { $in: albumIds } }) : [],
    genreIds.length ? source.repository(Genre).find({ id: { $in: genreIds } }) : [],
    artistIds.length ? source.repository(Artist).find({ id: { $in: artistIds } }) : [],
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
  const artistImage = new Map(artists.map((a) => [a.id, a.artistImageUrl]));
  const authorName = new Map(authors.map((c) => [c.id, c.name]));
  const authorOfficial = new Map(authors.map((c) => [c.id, c.isOfficial]));

  // Matched external-service links per song (direct: Deezer/Apple/iTunes; via Odesli: Tidal/
  // Spotify/YouTube/SoundCloud), with computed embeds where a provider offers one.
  const linksBySong = new Map<string, SongLinkDto[]>();
  // Preview clips are served by /v1/songs/:id/preview, not embedded here — just flag existence.
  const hasPreviewBySong = new Set<string>();
  for (const link of songLinks) {
    if (link.previewUrl) hasPreviewBySong.add(link.songId);
    if (!link.url) continue;
    const arr = linksBySong.get(link.songId) ?? [];
    arr.push({
      provider: link.provider,
      url: link.url,
      embedUrl: embedUrl(link),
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

  // Charted difficulty tiers per (chart, instrument) — canonical E→M→H→X order for the badge.
  const tiersByChartInstrument = new Map<string, string[]>();
  for (const cd of chartDifficulties) {
    const diff = lk.difficulty.get(cd.difficultyId);
    if (!diff) continue;
    const key = `${cd.chartId}|${cd.instrumentId}`;
    const arr = tiersByChartInstrument.get(key) ?? [];
    arr.push(diff);
    tiersByChartInstrument.set(key, arr);
  }

  const instrumentsByChart = new Map<string, SongChart["instruments"]>();
  for (const ci of chartInstruments) {
    const key = lk.instrument.get(ci.instrumentId);
    if (!key) continue;
    const arr = instrumentsByChart.get(ci.chartId) ?? [];
    arr.push({
      instrument: key,
      rating: ci.rating,
      difficulties: orderDifficulties(
        tiersByChartInstrument.get(`${ci.chartId}|${ci.instrumentId}`) ?? [],
      ),
    });
    instrumentsByChart.set(ci.chartId, arr);
  }

  const issuesByChart = new Map<string, SongChart["issues"]>();
  for (const ci of chartIssues) {
    const arr = issuesByChart.get(ci.chartId) ?? [];
    arr.push({
      code: ci.code,
      group: ci.group as SongChart["issues"][number]["group"],
      severity: ISSUE_SEVERITY_BY_CODE[ci.code] ?? "info",
      count: ci.count,
      sample: ci.sample,
    });
    issuesByChart.set(ci.chartId, arr);
  }

  // The rename-proof content fingerprint per chart (from its difficulty tiers + length + instruments),
  // so the desktop scanner can flag installed charts by set membership.
  const instrumentKeysByChart = new Map(
    [...instrumentsByChart].map(([chartId, arr]) => [
      chartId,
      arr.map((i) => i.instrument),
    ]),
  );
  const contentKeys = contentKeysByChart(
    charts,
    chartDifficulties,
    instrumentKeysByChart,
  );

  const chartsBySong = groupBy(charts, (c) => c.songId);

  // Song → setlist memberships, hydrated to what a compact setlist card needs (name + cover + count +
  // role). Detail only: kept off search results to keep that page lean (the shared base defaults it to
  // []). Coverless (community) setlists get a top-song cover collage; box-art setlists use artUrl.
  const setlistSongs =
    mode === "detail" && songIds.length
      ? await source.repository(SetlistSong).find({ songId: { $in: songIds } })
      : [];
  const setlistIds = uniq(setlistSongs.map((ss) => ss.setlistId));
  const setlistRows = setlistIds.length
    ? await source.repository(Setlist).find({ id: { $in: setlistIds } })
    : [];
  const setlistById = new Map(setlistRows.map((sl) => [sl.id, sl]));
  const coverlessIds = setlistRows.filter((sl) => !sl.artUrl).map((sl) => sl.id);
  const tilesBySetlist = coverlessIds.length
    ? await fetchCoverTiles(source, coverlessIds)
    : new Map<string, string[]>();

  const setlistsBySong = new Map<string, SongDetail["setlists"]>();
  for (const ss of setlistSongs) {
    if (!ss.songId) continue;
    const sl = setlistById.get(ss.setlistId);
    if (!sl) continue;
    const arr = setlistsBySong.get(ss.songId) ?? [];
    arr.push({
      id: sl.id,
      slug: sl.slug,
      name: sl.name,
      role: sl.roleId ? (lk.setlistRole.get(sl.roleId) ?? null) : null,
      artUrl: sl.artUrl,
      coverTiles: sl.artUrl ? [] : (tilesBySetlist.get(sl.id) ?? []),
      songCount: sl.songCount,
    });
    setlistsBySong.set(ss.songId, arr);
  }

  return songs.map((song) => {
    const songCharts = chartsBySong.get(song.id) ?? [];
    const base = {
      id: song.id,
      songKey: song.songKey,
      name: song.name,
      artist: song.artistCredit,
      artistId: song.artistId,
      artistImageUrl: artistImage.get(song.artistId) ?? null,
      album: song.albumId ? (albumName.get(song.albumId) ?? null) : null,
      albumId: song.albumId,
      year: song.year,
      genre: song.genreId ? (genreName.get(song.genreId) ?? null) : null,
      genreId: song.genreId,
      artUrl: song.artUrl,
      chartCount: songCharts.length, // = matching; equals totalCharts until filters land
      totalCharts: song.chartCount,
      setlists: [],
      links: linksBySong.get(song.id) ?? [],
      hasPreview: hasPreviewBySong.has(song.id),
    };
    if (mode === "search") {
      const charts = songCharts.map((chart) =>
        toCardChart(
          authorsByChart.get(chart.id) ?? [],
          officialCharts.has(chart.id),
          instrumentsByChart.get(chart.id) ?? [],
          (issuesByChart.get(chart.id) ?? []).map(({ severity, count }) => ({
            severity,
            count,
          })),
          contentKeys.get(chart.id) ?? "",
        ),
      );
      return { ...base, charts } satisfies SearchSong;
    }
    const charts = songCharts.map((chart) =>
      toSongChart(
        chart,
        authorsByChart.get(chart.id) ?? [],
        officialCharts.has(chart.id),
        instrumentsByChart.get(chart.id) ?? [],
        issuesByChart.get(chart.id) ?? [],
        contentKeys.get(chart.id) ?? "",
        lk,
      ),
    );
    return {
      ...base,
      charts,
      setlists: setlistsBySong.get(song.id) ?? [],
    } satisfies SongDetail;
  });
}
