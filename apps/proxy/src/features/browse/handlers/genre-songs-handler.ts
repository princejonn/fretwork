import type { BrowseSong, SongsResponse } from "@fretwork/contract";
import { InternalServerError } from "@lindorm/errors";
import { Song } from "../../../proteus/postgres/entities/index.js";
import type { ServerHandler } from "../../../types/context.js";
import { artUrl } from "../../../utils/media-url.js";
import { genreSongsRequestSchema } from "../schemas/genre-songs-request.js";

/**
 * `GET /v1/genres/:genreId/songs` — songs in this genre. `Song.genreId` is a real
 * column, so this is a direct paginated repository read (cached), sortable by any
 * Song column, with the album loaded via a relation.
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
  const orderBy = { [order]: dir === "asc" ? "ASC" : "DESC", id: "ASC" } as Partial<
    Record<keyof Song, "ASC" | "DESC">
  >;

  const { data: songs, ...pagination } = await proteus.repository(Song).findPaginated(
    { genreId, chartCount: { $gt: 0 } }, // exclude orphan (0-chart) songs
    { order: orderBy, relations: ["album"], page, pageSize },
  );

  return {
    body: {
      ...pagination,
      data: songs.map((song): BrowseSong => ({
        songKey: song.songKey,
        name: song.name,
        artist: song.artistCredit,
        album: song.album?.name ?? null,
        year: song.year,
        artUrl: artUrl(song.albumArtMd5),
        chartCount: song.chartCount,
      })),
    },
  };
};
