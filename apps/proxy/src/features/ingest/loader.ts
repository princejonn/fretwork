import { normalizeCharterName } from "@fretwork/core";
import type { IProteusSource } from "@lindorm/proteus";
import {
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
import { resolveSongIdentity, type ResolveSongOptions } from "./song-identity.js";
import type { ChartInput } from "./transform.js";

export type LoadResult = {
  songs: number;
  charts: number;
  genres: number;
  charters: number;
};

/** Load a lookup table into a `key → id` map (seeded lookups are small + fixed). */
const keyToId = async (
  source: IProteusSource,
  entity: typeof Variant | typeof DrumType | typeof Instrument,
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
 * Song, then upsert the Song/Chart graph (find-or-create Genre/Charter,
 * link instruments). Idempotent — Song by `songKey`, Chart by `enchorChartId`,
 * junctions by their composite keys — so re-runs converge.
 */
export const loadCharts = async (
  source: IProteusSource,
  charts: ChartInput[],
  options: ResolveSongOptions = {},
): Promise<LoadResult> => {
  const songRepo = source.repository(Song);
  const chartRepo = source.repository(Chart);
  const genreRepo = source.repository(Genre);
  const charterRepo = source.repository(Charter);
  const chartCharterRepo = source.repository(ChartCharter);
  const chartInstrumentRepo = source.repository(ChartInstrument);

  const variants = await keyToId(source, Variant);
  const drumTypes = await keyToId(source, DrumType);
  const instruments = await keyToId(source, Instrument);

  // Grown lookups, cached in memory and find-or-created on a miss.
  // Grown lookups, cached in memory and find-or-created on a miss. We cache the
  // entities (not ids) because proteus derives FK columns from the relation
  // object set on the owning row, not from the @RelationId column.
  const genreCache = new Map<string, Genre>(); // name → Genre
  const charterCache = new Map<string, Charter>(); // normalizedName → Charter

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
    // Song.genre is an FK-only column (no navigable relation), so set genreId.
    const songGenre = await resolveGenre(identity.genre);
    const song = await songRepo.upsert(
      songRepo.create({
        songKey: identity.songKey,
        name: identity.name,
        artist: identity.artist,
        album: identity.album,
        year: identity.year,
        albumArtMd5: identity.albumArtMd5,
        genreId: songGenre?.id ?? null,
      }),
      { conflictOn: ["songKey"] },
    );

    for (const chart of group) {
      const variantId = variants.get(chart.variant);
      if (!variantId) throw new Error(`loadCharts: unseeded variant "${chart.variant}"`);

      // Chart.song and Chart.genre are navigable relations — set the entity so
      // proteus populates song_id / genre_id. variant/drumType/source are FK-only
      // columns set directly.
      const saved = await chartRepo.upsert(
        chartRepo.create({
          enchorChartId: chart.enchorChartId,
          md5: chart.md5,
          chartHash: chart.chartHash,
          albumArtMd5: chart.albumArtMd5,
          icon: chart.icon,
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
          sourceSetlistId: null,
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
    }
  }

  return {
    songs: groups.size,
    charts: charts.length,
    genres: genreCache.size,
    charters: charterCache.size,
  };
};
