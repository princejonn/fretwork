import {
  fold,
  isPlaceholderAlbum,
  normalizeCharterName,
  primaryArtist,
} from "@fretwork/core";
import type { IProteusSource } from "@lindorm/proteus";
import {
  Album,
  Artist,
  Chart,
  ChartCharter,
  ChartDifficulty,
  ChartInstrument,
  Charter,
  Difficulty,
  DrumType,
  Genre,
  Instrument,
  Setlist,
  Song,
  Variant,
} from "../../proteus/postgres/entities/index.js";
import { resolveSongIdentity, type ResolveSongOptions } from "./song-identity.js";
import { iconToSlug } from "./setlist/sources.js";
import type { ChartInput } from "./transform.js";

export type LoadResult = {
  songs: number;
  charts: number;
  artists: number;
  albums: number;
  genres: number;
  charters: number;
};

/** Load a lookup table into a `key → id` map (seeded lookups are small + fixed). */
const keyToId = async (
  source: IProteusSource,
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
 * Album (scoped to the artist), Genre, Charter, and link instruments. Idempotent
 * (Song by `songKey`, Chart by `enchorChartId`, dimensions by their natural keys),
 * so re-runs converge. Relations are set as objects (not @RelationId columns),
 * because proteus derives the FK from the relation on the owning row.
 */
export const loadCharts = async (
  source: IProteusSource,
  charts: ChartInput[],
  options: ResolveSongOptions = {},
): Promise<LoadResult> => {
  const songRepo = source.repository(Song);
  const chartRepo = source.repository(Chart);
  const artistRepo = source.repository(Artist);
  const albumRepo = source.repository(Album);
  const genreRepo = source.repository(Genre);
  const charterRepo = source.repository(Charter);
  const chartCharterRepo = source.repository(ChartCharter);
  const chartInstrumentRepo = source.repository(ChartInstrument);
  const chartDifficultyRepo = source.repository(ChartDifficulty);

  const variants = await keyToId(source, Variant);
  const drumTypes = await keyToId(source, DrumType);
  const instruments = await keyToId(source, Instrument);
  const difficulties = await keyToId(source, Difficulty);

  // icon -> setlist id, for the chart -> source-setlist link (seeded setlists).
  const setlists = await source.repository(Setlist).find({});
  const slugToSetlistId = new Map(setlists.map((s) => [s.slug, s.id]));
  const iconToSetlistId = new Map<string, string>();
  for (const [icon, slug] of iconToSlug()) {
    const id = slugToSetlistId.get(slug);
    if (id) iconToSetlistId.set(icon, id);
  }

  // Grown dimensions, cached in memory and find-or-created on a miss. We cache the
  // entities (not ids) because proteus derives FK columns from the relation object.
  const artistCache = new Map<string, Artist>(); // normalizedName → Artist
  const albumCache = new Map<string, Album>(); // `${artistId}|${normalizedName}` → Album
  const genreCache = new Map<string, Genre>(); // name → Genre
  const charterCache = new Map<string, Charter>(); // normalizedName → Charter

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
    albumArtMd5: string | null,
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
      { artist, name, normalizedName, albumArtMd5, year },
    );
    albumCache.set(cacheKey, album);
    return album;
  };

  const resolveGenre = async (name: string | null): Promise<Genre | null> => {
    if (!name) return null;
    const cached = genreCache.get(name);
    if (cached) return cached;
    const genre = await genreRepo.findOneOrSave({ name }, { name });
    genreCache.set(name, genre);
    return genre;
  };

  const resolveCharter = async (displayName: string): Promise<Charter> => {
    const normalizedName = normalizeCharterName(displayName);
    const cached = charterCache.get(normalizedName);
    if (cached) return cached;
    const charter = await charterRepo.findOneOrSave(
      { normalizedName },
      { name: displayName, normalizedName, isOfficial: false },
    );
    charterCache.set(normalizedName, charter);
    return charter;
  };

  const groups = groupBySongKey(charts);

  for (const group of groups.values()) {
    const identity = resolveSongIdentity(group, options);
    const artist = await resolveArtist(identity.artist);
    const album = await resolveAlbum(
      artist,
      identity.album,
      identity.albumArtMd5,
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
        albumArtMd5: identity.albumArtMd5,
      }),
      { conflictOn: ["songKey"] },
    );

    for (const chart of group) {
      const variantId = variants.get(chart.variant);
      if (!variantId) throw new Error(`loadCharts: unseeded variant "${chart.variant}"`);

      const saved = await chartRepo.upsert(
        chartRepo.create({
          enchorChartId: chart.enchorChartId,
          md5: chart.md5,
          chartHash: chart.chartHash,
          albumArtMd5: chart.albumArtMd5,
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
          modifiedAt: chart.modifiedAt,
          raw: chart.raw,
          sourceSetlistId: chart.icon
            ? (iconToSetlistId.get(chart.icon.toLowerCase()) ?? null)
            : null,
        }),
        { conflictOn: ["enchorChartId"] },
      );

      for (const [position, displayName] of chart.charters.entries()) {
        const charter = await resolveCharter(displayName);
        await chartCharterRepo.findOneOrSave(
          { chartId: saved.id, charterId: charter.id },
          { chart: saved, charter, position },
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
    }
  }

  return {
    songs: groups.size,
    charts: charts.length,
    artists: artistCache.size,
    albums: albumCache.size,
    genres: genreCache.size,
    charters: charterCache.size,
  };
};
