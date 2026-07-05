import type { AlbumsResponse } from "@fretwork/contract";
import { InternalServerError } from "@lindorm/errors";
import { genreAlbumsRequestSchema } from "../schemas/genre-albums-request.js";
import { Album, GenreAlbum } from "../../../proteus/postgres/entities/index.js";
import type { ServerHandler } from "../../../types/context.js";
import { artUrl } from "../../../utils/media-url.js";

/**
 * `GET /v1/genres/:genreId/albums` — albums with a song in this genre, ordered
 * by their genre-scoped song count (from the GenreAlbum junction). Hydrates the
 * album display fields with one batched, cached `find`.
 */
export const genreAlbumsHandler: ServerHandler<
  typeof genreAlbumsRequestSchema,
  AlbumsResponse
> = async (ctx) => {
  const proteus = ctx.proteus;
  if (!proteus)
    throw new InternalServerError("Proteus source not configured", {
      code: "proteus_not_configured",
    });

  const { genreId, page, pageSize, dir } = ctx.data;
  const { data: links, ...pagination } = await proteus
    .repository(GenreAlbum)
    .findPaginated(
      { genreId },
      { order: { songCount: dir === "asc" ? "ASC" : "DESC", id: "ASC" }, page, pageSize },
    );

  const albums = links.length
    ? await proteus.repository(Album).find({ id: { $in: links.map((l) => l.albumId) } })
    : [];
  const byId = new Map(albums.map((a) => [a.id, a]));

  return {
    body: {
      ...pagination,
      data: links.map((link) => {
        const album = byId.get(link.albumId);
        return {
          id: link.albumId,
          name: album?.name ?? "",
          artistId: album?.artistId ?? "",
          year: album?.year ?? null,
          artUrl: artUrl(album?.albumArtMd5),
          songCount: link.songCount, // genre-scoped
        };
      }),
    },
  };
};
