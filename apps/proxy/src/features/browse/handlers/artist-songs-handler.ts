import type { BrowseSong, SongsResponse } from "@fretwork/contract";
import { InternalServerError } from "@lindorm/errors";
import { uniq } from "@lindorm/utils";
import { Album, Song } from "../../../proteus/postgres/entities/index.js";
import { frag } from "../../search/queries/project-songs.js";
import type { ServerHandler } from "../../../types/context.js";
import { artistSongsRequestSchema } from "../schemas/artist-songs-request.js";
import { buildOrder } from "../utils/build-order.js";
import { resolveRequiredFilter } from "../utils/required-filter.js";
import { loadSongCardData } from "../utils/song-card-data.js";

/**
 * `GET /v1/artists/:artistId/songs` — songs by this artist (`Song.artistId` is a real column). Without
 * the opinionated `required*` filters it's a direct cached paginated read; when they're set it drops
 * to a `queryBuilder` with a same-chart EXISTS (a chart covering every required instrument + by a
 * required author). An artist's songs span many albums, so album names are batch-loaded per-row.
 */
export const artistSongsHandler: ServerHandler<
  typeof artistSongsRequestSchema,
  SongsResponse
> = async (ctx) => {
  if (!ctx.db)
    throw new InternalServerError("Proteus source not configured", {
      code: "proteus_not_configured",
    });

  const {
    artistId,
    page,
    pageSize,
    sort,
    requiredInstruments,
    requiredAuthors,
    requiredDifficulties,
  } = ctx.data;
  const orderBy = buildOrder(sort);
  const required = resolveRequiredFilter(
    requiredInstruments,
    requiredAuthors,
    requiredDifficulties,
  );

  let songs: Song[];
  let pagination: Omit<SongsResponse, "data">;
  if (required) {
    const [rows, total] = await ctx.db
      .queryBuilder(Song)
      .where({ artistId, chartCount: { $gt: 0 } })
      .whereRaw(frag(required))
      .orderBy(orderBy)
      .skip((page - 1) * pageSize)
      .take(pageSize)
      .getManyAndCount();
    songs = rows;
    pagination = {
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
      hasMore: page * pageSize < total,
    };
  } else {
    const { data, ...rest } = await ctx.db.repository(Song).findPaginated(
      { artistId, chartCount: { $gt: 0 } }, // exclude orphan (0-chart) songs
      { order: orderBy, page, pageSize },
    );
    songs = data;
    pagination = rest;
  }

  // An artist's songs span many albums, so resolve each song's album name per-row.
  const nonNull = (v: string | null): v is string => v != null;
  const albumIds = uniq<string>(songs.map((s) => s.albumId).filter(nonNull));
  const albums = albumIds.length
    ? await ctx.db.repository(Album).find({ id: { $in: albumIds } })
    : [];
  const albumName = new Map(albums.map((a) => [a.id, a.name]));

  const card = await loadSongCardData(
    ctx.db,
    songs.map((s) => s.id),
  );

  return {
    body: {
      ...pagination,
      data: songs.map((song): BrowseSong => ({
        id: song.id,
        songKey: song.songKey,
        name: song.name,
        artist: song.artistCredit,
        album: song.albumId ? (albumName.get(song.albumId) ?? null) : null,
        year: song.year,
        artUrl: song.artUrl,
        chartCount: song.chartCount,
        hasPreview: card.hasPreview.has(song.id),
        charts: card.chartsBySong.get(song.id) ?? [],
      })),
    },
  };
};
