import {
  chartFingerprint,
  fold,
  isPlaceholderAlbum,
  normalizeAuthorName,
  primaryArtist,
} from "@fretwork/core";
import type { IProteusSource } from "@lindorm/proteus";
import {
  Album,
  Artist,
  Chart,
  ChartAuthor,
  ChartDifficulty,
  ChartInstrument,
  ChartIssue,
  Author,
  Difficulty,
  DrumType,
  Genre,
  Instrument,
  Song,
  Variant,
} from "../../proteus/postgres/entities/index.js";
import { parseYear } from "./parse-year.js";
import { type IdentityInput, resolveSongIdentity } from "./song-identity.js";
import type { ChartInput } from "./transform.js";

export type LoadResult = {
  songs: number;
  charts: number;
  artists: number;
  albums: number;
  genres: number;
  authors: number;
};

export type LoadOptions = {
  /**
   * Re-resolve each song's canonical identity from its FULL chart set — the input
   * charts PLUS the song's existing charts already in the DB. Needed for delta
   * loads: the input may carry only a few of a song's charts, and identity must not
   * flip based on that partial set. Off for a from-empty full load (the input is
   * already the complete set per song), which avoids a needless existing-charts read.
   */
  reResolveFromExisting?: boolean;
};

/** Load a lookup table into a `key → id` map (seeded lookups are small + fixed). */
const keyToId = async (
  source: Pick<IProteusSource, "repository">,
  entity: typeof Variant | typeof DrumType | typeof Instrument | typeof Difficulty,
): Promise<Map<string, string>> => {
  const rows = await source.repository(entity).find({});
  return new Map(rows.map((row) => [row.key, row.id]));
};

const groupBySongKey = (charts: ChartInput[]): Map<string, ChartInput[]> => {
  const groups = new Map<string, ChartInput[]>();
  for (const chart of charts) {
    const group = groups.get(chart.songKey);
    if (group) group.push(chart);
    else groups.set(chart.songKey, [chart]);
  }
  return groups;
};

/**
 * Load enriched charts into Postgres: group by songKey, resolve the canonical
 * Song, then upsert the Song/Chart graph — find-or-create Artist (primary),
 * Album (scoped to the artist), Genre, Author, and link instruments. Idempotent
 * (Song by `songKey`, Chart by `enchorChartId`, dimensions by their natural keys),
 * so re-runs converge. Relations are set as objects (not @RelationId columns),
 * because proteus derives the FK from the relation on the owning row.
 */
export const loadCharts = async (
  // Accepts a full source OR a transaction context (both expose `repository`), so the
  // worker can run each page inside `source.transaction(...)` for atomic commits.
  source: Pick<IProteusSource, "repository">,
  charts: ChartInput[],
  opts: LoadOptions = {},
): Promise<LoadResult> => {
  const songRepo = source.repository(Song);
  const chartRepo = source.repository(Chart);
  const artistRepo = source.repository(Artist);
  const albumRepo = source.repository(Album);
  const genreRepo = source.repository(Genre);
  const authorRepo = source.repository(Author);
  const chartAuthorRepo = source.repository(ChartAuthor);
  const chartInstrumentRepo = source.repository(ChartInstrument);
  const chartDifficultyRepo = source.repository(ChartDifficulty);
  const chartIssueRepo = source.repository(ChartIssue);

  const variants = await keyToId(source, Variant);
  const drumTypes = await keyToId(source, DrumType);
  const instruments = await keyToId(source, Instrument);
  const difficulties = await keyToId(source, Difficulty);
  const variantKeyById = new Map([...variants].map(([key, id]) => [id, key]));

  // Grown dimensions, cached in memory and find-or-created on a miss. We cache the
  // entities (not ids) because proteus derives FK columns from the relation object.
  const artistCache = new Map<string, Artist>(); // normalizedName → Artist
  const albumCache = new Map<string, Album>(); // `${artistId}|${normalizedName}` → Album
  const genreCache = new Map<string, Genre>(); // normalizedName → Genre
  const authorCache = new Map<string, Author>(); // normalizedName → Author

  const resolveArtist = async (credit: string): Promise<Artist> => {
    const name = primaryArtist(credit);
    const normalizedName = fold(name) || name.trim().toLowerCase();
    const cached = artistCache.get(normalizedName);
    if (cached) return cached;
    const artist = await artistRepo.findOneOrSave(
      { normalizedName },
      { name, normalizedName },
    );
    artistCache.set(normalizedName, artist);
    return artist;
  };

  const resolveAlbum = async (
    artist: Artist,
    albumName: string | null,
    artUrl: string | null,
    year: string | null,
  ): Promise<Album | null> => {
    if (isPlaceholderAlbum(albumName)) return null;
    const name = albumName!.trim();
    const normalizedName = fold(name) || name.toLowerCase();
    const cacheKey = `${artist.id}|${normalizedName}`;
    const cached = albumCache.get(cacheKey);
    if (cached) return cached;
    // First insert sets the representative art/year; later songs keep it.
    const album = await albumRepo.findOneOrSave(
      { artistId: artist.id, normalizedName },
      { artist, name, normalizedName, artUrl, year },
    );
    albumCache.set(cacheKey, album);
    return album;
  };

  const resolveGenre = async (rawName: string | null): Promise<Genre | null> => {
    const name = rawName?.trim();
    if (!name) return null;
    const normalizedName = fold(name) || name.toLowerCase();
    const cached = genreCache.get(normalizedName);
    if (cached) return cached;
    const genre = await genreRepo.findOneOrSave(
      { normalizedName },
      { name, normalizedName },
    );
    genreCache.set(normalizedName, genre);
    return genre;
  };

  // The studios that authored the official on-disc charts (GH/RB/Live). Only their
  // EXACT credit marks an author official — community re-rips that merely mention a
  // studio (e.g. "Neversoft (FB)") are not. Curated; extend as needed.
  const OFFICIAL_AUTHORS = new Set(["harmonix", "neversoft", "freestylegames"]);

  const resolveAuthor = async (displayName: string): Promise<Author> => {
    const normalizedName = normalizeAuthorName(displayName);
    const cached = authorCache.get(normalizedName);
    if (cached) return cached;
    const author = await authorRepo.findOneOrSave(
      { normalizedName },
      {
        name: displayName,
        normalizedName,
        isOfficial: OFFICIAL_AUTHORS.has(normalizedName),
      },
    );
    authorCache.set(normalizedName, author);
    return author;
  };

  /**
   * Reconstruct a song's EXISTING charts (already in the DB) as identity inputs, so
   * a delta can re-resolve from the full set. Cheap per song: one Song lookup, one
   * charts read (with genre), one instrument-count read.
   */
  const existingIdentityInputs = async (songKey: string): Promise<IdentityInput[]> => {
    const existingSong = await songRepo.findOne({ songKey });
    if (!existingSong) return [];
    const existingCharts = await chartRepo.find(
      { songId: existingSong.id },
      { relations: ["genre"] },
    );
    if (existingCharts.length === 0) return [];
    const links = await chartInstrumentRepo.find({
      chartId: { $in: existingCharts.map((chart) => chart.id) },
    });
    const instrumentCount = new Map<string, number>();
    for (const link of links)
      instrumentCount.set(link.chartId, (instrumentCount.get(link.chartId) ?? 0) + 1);

    return existingCharts.map((chart) => ({
      songKey,
      name: chart.name,
      artist: chart.artist,
      album: chart.album,
      year: chart.year,
      genre: chart.genre?.name ?? null,
      artUrl: chart.artUrl,
      variant: variantKeyById.get(chart.variantId) ?? chart.variantId,
      issueCount: chart.issueCount,
      instruments: new Array<unknown>(instrumentCount.get(chart.id) ?? 0),
      modifiedAt: chart.modifiedAt,
      enchorChartId: chart.enchorChartId,
    }));
  };

  const groups = groupBySongKey(charts);

  for (const group of groups.values()) {
    // Delta loads re-resolve identity from the input charts + the song's existing
    // charts (the input can be a partial set); a delta chart supersedes its existing
    // twin (same enchorChartId). A full load skips this — the input IS the full set.
    let identityInputs: IdentityInput[] = group;
    if (opts.reResolveFromExisting) {
      const deltaIds = new Set(group.map((chart) => chart.enchorChartId));
      const existing = await existingIdentityInputs(group[0].songKey);
      identityInputs = [
        ...group,
        ...existing.filter((e) => !deltaIds.has(e.enchorChartId)),
      ];
    }
    const identity = resolveSongIdentity(identityInputs);
    const artist = await resolveArtist(identity.artist);
    const album = await resolveAlbum(
      artist,
      identity.album,
      identity.artUrl,
      identity.year,
    );
    const songGenre = await resolveGenre(identity.genre);

    const song = await songRepo.upsert(
      songRepo.create({
        songKey: identity.songKey,
        name: identity.name,
        artistCredit: identity.artist,
        artist,
        album,
        genre: songGenre,
        year: identity.year,
        yearNum: parseYear(identity.year),
        artUrl: identity.artUrl,
      }),
      { conflictOn: ["songKey"] },
    );

    for (const chart of group) {
      const variantId = variants.get(chart.variant);
      if (!variantId) throw new Error(`loadCharts: unseeded variant "${chart.variant}"`);

      const saved = await chartRepo.upsert(
        chartRepo.create({
          enchorChartId: chart.enchorChartId,
          downloadUrl: chart.downloadUrl,
          chartHash: chart.chartHash,
          md5: chart.md5,
          // Rename-proof content fingerprint — same key the desktop scanner builds, so an installed
          // chart matches by set membership + the resolve endpoint can exact-match it. maxNps ?? 0
          // mirrors the scanner; count>0 tiers only (transform already filtered).
          contentKey: chartFingerprint({
            tiers: chart.difficulties.map((tier) => ({
              noteCount: tier.noteCount,
              maxNps: tier.maxNps ?? 0,
            })),
            lengthSec: chart.lengthSec,
            instruments: chart.instruments.map((i) => i.instrument),
          }),
          artUrl: chart.artUrl,
          icon: chart.icon,
          source: chart.source,
          song,
          name: chart.name,
          artist: chart.artist,
          album: chart.album,
          year: chart.year,
          genre: await resolveGenre(chart.genre),
          variantId,
          drumTypeId: chart.drumType ? (drumTypes.get(chart.drumType) ?? null) : null,
          drumsReviewed: chart.drumsReviewed,
          lengthSec: chart.lengthSec,
          yearNum: chart.yearNum,
          avgNps: chart.avgNps,
          maxNps: chart.maxNps,
          ...chart.flags,
          issueCount: chart.issueCount,
          modifiedAt: chart.modifiedAt,
        }),
        { conflictOn: ["enchorChartId"] },
      );

      for (const [position, displayName] of chart.authors.entries()) {
        const author = await resolveAuthor(displayName);
        await chartAuthorRepo.findOneOrSave(
          { chartId: saved.id, authorId: author.id },
          { chart: saved, author, position },
        );
      }

      for (const { instrument, rating } of chart.instruments) {
        const instrumentId = instruments.get(instrument);
        if (!instrumentId) continue;
        await chartInstrumentRepo.findOneOrSave(
          { chartId: saved.id, instrumentId },
          { chart: saved, instrumentId, rating },
        );
      }

      for (const tier of chart.difficulties) {
        const instrumentId = instruments.get(tier.instrument);
        const difficultyId = difficulties.get(tier.difficulty);
        if (!instrumentId || !difficultyId) continue;
        await chartDifficultyRepo.findOneOrSave(
          { chartId: saved.id, instrumentId, difficultyId },
          {
            chartId: saved.id,
            instrumentId,
            difficultyId,
            noteCount: tier.noteCount,
            maxNps: tier.maxNps,
            trackHash: tier.trackHash,
          },
        );
      }

      // Full-replace the chart's issues (counts/codes shift on re-scan, and a fixed problem must
      // drop its old row — findOneOrSave can't express that, so delete-then-insert).
      await chartIssueRepo.delete({ chartId: saved.id });
      if (chart.issues.length > 0) {
        await chartIssueRepo.save(
          chart.issues.map((issue) =>
            chartIssueRepo.create({
              chartId: saved.id,
              code: issue.code,
              group: issue.group,
              count: issue.count,
              sample: issue.sample,
            }),
          ),
        );
      }
    }
  }

  return {
    songs: groups.size,
    charts: charts.length,
    artists: artistCache.size,
    albums: albumCache.size,
    genres: genreCache.size,
    authors: authorCache.size,
  };
};
