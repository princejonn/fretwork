import type { BrowseSong, SongsResponse } from "@fretwork/contract";
import { InternalServerError } from "@lindorm/errors";
import { uniq } from "@lindorm/utils";
import { genreSongsRequestSchema } from "../schemas/genre-songs-request.js";
import { Album, Song } from "../../../proteus/postgres/entities/index.js";
import type { ServerHandler } from "../../../types/context.js";

/**
 * `GET /v1/genres/:genreId/songs` — songs in this genre. `Song.genreId` is a real
 * column, so this is a direct paginated repository read (cached), sortable by any
 * Song column. Album names are hydrated with one batched, cached `find`.
 */
export const genreSongsHandler: ServerHandler<
  typeof genreSongsRequestSchema,
  SongsResponse
> = async (ctx) => {
  const proteus = ctx.proteus;
  if (!proteus)
    throw new InternalServerError("Proteus source not configured", {
      code: "proteus_not_configured",
    });

  const { genreId, page, pageSize, dir, order } = ctx.data;
  const orderBy = { [order]: dir === "asc" ? "ASC" : "DESC" } as Partial<
    Record<keyof Song, "ASC" | "DESC">
  >;
  const { data: songs, ...pagination } = await proteus
    .repository(Song)
    .findPaginated({ genreId }, { order: orderBy, page, pageSize });

  const nonNull = (v: string | null): v is string => v != null;
  const albumIds = uniq<string>(songs.map((s) => s.albumId).filter(nonNull));
  const albums = albumIds.length
    ? await proteus.repository(Album).find({ id: { $in: albumIds } })
    : [];
  const albumName = new Map(albums.map((a) => [a.id, a.name]));

  return {
    body: {
      ...pagination,
      data: songs.map((song): BrowseSong => ({
        songKey: song.songKey,
        name: song.name,
        artist: song.artistCredit,
        album: song.albumId ? (albumName.get(song.albumId) ?? null) : null,
        year: song.year,
        albumArtMd5: song.albumArtMd5,
        chartCount: song.chartCount,
      })),
    },
  };
};
