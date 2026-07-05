import type { ArtistsResponse } from "@fretwork/contract";
import { InternalServerError } from "@lindorm/errors";
import { genreArtistsRequestSchema } from "../schemas/genre-artists-request.js";
import { Artist, GenreArtist } from "../../../proteus/postgres/entities/index.js";
import type { ServerHandler } from "../../../types/context.js";
import { artUrl } from "../../../utils/media-url.js";

/**
 * `GET /v1/genres/:genreId/artists` — artists with a song in this genre, ordered
 * by their genre-scoped song count (from the GenreArtist junction). Hydrates the
 * artist name (+ global albumCount) with one batched, cached `find`.
 */
export const genreArtistsHandler: ServerHandler<
  typeof genreArtistsRequestSchema,
  ArtistsResponse
> = async (ctx) => {
  const proteus = ctx.proteus;
  if (!proteus)
    throw new InternalServerError("Proteus source not configured", {
      code: "proteus_not_configured",
    });

  const { genreId, page, pageSize, dir } = ctx.data;
  const { data: links, ...pagination } = await proteus
    .repository(GenreArtist)
    .findPaginated(
      { genreId },
      { order: { songCount: dir === "asc" ? "ASC" : "DESC", id: "ASC" }, page, pageSize },
    );

  const artists = links.length
    ? await proteus.repository(Artist).find({ id: { $in: links.map((l) => l.artistId) } })
    : [];
  const byId = new Map(artists.map((a) => [a.id, a]));

  return {
    body: {
      ...pagination,
      data: links.map((link) => {
        const artist = byId.get(link.artistId);
        return {
          id: link.artistId,
          name: artist?.name ?? "",
          artUrl: artUrl(artist?.albumArtMd5),
          imageUrl: artist?.artistImageUrl ?? null,
          songCount: link.songCount, // genre-scoped
          albumCount: artist?.albumCount ?? 0, // global
        };
      }),
    },
  };
};
