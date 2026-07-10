import type { BrowseSong, SongsResponse } from "@fretwork/contract";
import { InternalServerError } from "@lindorm/errors";
import { Album, Song } from "../../../proteus/postgres/entities/index.js";
import { frag } from "../../search/queries/project-songs.js";
import type { ServerHandler } from "../../../types/context.js";
import { albumSongsRequestSchema } from "../schemas/album-songs-request.js";
import { buildOrder } from "../utils/build-order.js";
import { resolveRequiredFilter } from "../utils/required-filter.js";
import { loadSongCardData } from "../utils/song-card-data.js";

/**
 * `GET /v1/albums/:albumId/songs` — songs on this album (`Song.albumId` is a real column). A direct
 * cached paginated read normally; when the opinionated `required*` filters are set it drops to a
 * `queryBuilder` with a same-chart EXISTS. The album name is the same for every row (this album).
 */
export const albumSongsHandler: ServerHandler<
  typeof albumSongsRequestSchema,
  SongsResponse
> = async (ctx) => {
  if (!ctx.db)
    throw new InternalServerError("Proteus source not configured", {
      code: "proteus_not_configured",
    });

  const {
    albumId,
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
      .where({ albumId, chartCount: { $gt: 0 } })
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
    const { data, ...rest } = await ctx.db
      .repository(Song)
      .findPaginated(
        { albumId, chartCount: { $gt: 0 } },
        { order: orderBy, page, pageSize },
      );
    songs = data;
    pagination = rest;
  }

  // Every row is on this album, so its name is the same — fetch it once.
  const album = await ctx.db.repository(Album).findOne({ id: albumId });
  const albumName = album?.name ?? null;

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
        album: albumName,
        year: song.year,
        artUrl: song.artUrl,
        chartCount: song.chartCount,
        hasPreview: card.hasPreview.has(song.id),
        charts: card.chartsBySong.get(song.id) ?? [],
      })),
    },
  };
};
