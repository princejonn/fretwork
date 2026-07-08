import type { AlbumsResponse } from "@fretwork/contract";
import { InternalServerError } from "@lindorm/errors";
import { uniq } from "@lindorm/utils";
import { genreAlbumsRequestSchema } from "../schemas/genre-albums-request.js";
import { Album, Artist, GenreAlbum } from "../../../proteus/postgres/entities/index.js";
import type { ServerHandler } from "../../../types/context.js";

/**
 * `GET /v1/genres/:genreId/albums` — albums with a song in this genre, ordered
 * by their genre-scoped song count (from the GenreAlbum junction). Hydrates the
 * album display fields with one batched, cached `find`.
 */
export const genreAlbumsHandler: ServerHandler<
  typeof genreAlbumsRequestSchema,
  AlbumsResponse
> = async (ctx) => {
  if (!ctx.proteus)
    throw new InternalServerError("Proteus source not configured", {
      code: "proteus_not_configured",
    });

  const { genreId, page, pageSize, dir } = ctx.data;
  const { data: links, ...pagination } = await ctx.proteus
    .repository(GenreAlbum)
    .findPaginated(
      { genreId },
      { order: { songCount: dir === "asc" ? "ASC" : "DESC", id: "ASC" }, page, pageSize },
    );

  const albums = links.length
    ? await ctx.proteus
        .repository(Album)
        .find({ id: { $in: links.map((l) => l.albumId) } })
    : [];
  const byId = new Map(albums.map((a) => [a.id, a]));

  const artistIds = uniq(albums.map((a) => a.artistId));
  const artists = artistIds.length
    ? await ctx.proteus.repository(Artist).find({ id: { $in: artistIds } })
    : [];
  const artistName = new Map(artists.map((a) => [a.id, a.name]));

  return {
    body: {
      ...pagination,
      data: links.map((link) => {
        const album = byId.get(link.albumId);
        return {
          id: link.albumId,
          name: album?.name ?? "",
          artist: album ? (artistName.get(album.artistId) ?? "") : "",
          artistId: album?.artistId ?? "",
          year: album?.year ?? null,
          artUrl: album?.artUrl ?? null,
          songCount: link.songCount, // genre-scoped
        };
      }),
    },
  };
};
