import type { BrowseSong, SongsResponse } from "@fretwork/contract";
import { InternalServerError } from "@lindorm/errors";
import { Song } from "../../../proteus/postgres/entities/index.js";
import type { ServerHandler } from "../../../types/context.js";
import { artUrl } from "../../../utils/media-url.js";
import { albumSongsRequestSchema } from "../schemas/album-songs-request.js";

/**
 * `GET /v1/albums/:albumId/songs` — songs on this album. `Song.albumId` is a real column, so this is
 * a direct paginated repository read (cached), excluding orphan (0-chart) songs.
 */
export const albumSongsHandler: ServerHandler<
  typeof albumSongsRequestSchema,
  SongsResponse
> = async (ctx) => {
  const proteus = ctx.proteus;
  if (!proteus)
    throw new InternalServerError("Proteus source not configured", {
      code: "proteus_not_configured",
    });

  const { albumId, page, pageSize, dir, order } = ctx.data;
  const orderBy = { [order]: dir === "asc" ? "ASC" : "DESC", id: "ASC" } as Partial<
    Record<keyof Song, "ASC" | "DESC">
  >;

  const { data: songs, ...pagination } = await proteus
    .repository(Song)
    .findPaginated(
      { albumId, chartCount: { $gt: 0 } },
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
