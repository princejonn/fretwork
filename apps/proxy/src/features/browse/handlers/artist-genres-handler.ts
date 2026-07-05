import type { GenresResponse } from "@fretwork/contract";
import { InternalServerError } from "@lindorm/errors";
import { artistGenresRequestSchema } from "../schemas/artist-genres-request.js";
import { Genre, GenreArtist } from "../../../proteus/postgres/entities/index.js";
import type { ServerHandler } from "../../../types/context.js";
import { artUrl } from "../../../utils/media-url.js";

/**
 * `GET /v1/artists/:artistId/genres` — genres this artist has songs in, ordered
 * by the artist-scoped song count (from the GenreArtist junction). Hydrates the
 * genre name (+ global chartCount) with one batched, cached `find`.
 */
export const artistGenresHandler: ServerHandler<
  typeof artistGenresRequestSchema,
  GenresResponse
> = async (ctx) => {
  const proteus = ctx.proteus;
  if (!proteus)
    throw new InternalServerError("Proteus source not configured", {
      code: "proteus_not_configured",
    });

  const { artistId, page, pageSize, dir } = ctx.data;
  const { data: links, ...pagination } = await proteus
    .repository(GenreArtist)
    .findPaginated(
      { artistId },
      { order: { songCount: dir === "asc" ? "ASC" : "DESC", id: "ASC" }, page, pageSize },
    );

  const genres = links.length
    ? await proteus.repository(Genre).find({ id: { $in: links.map((l) => l.genreId) } })
    : [];
  const byId = new Map(genres.map((g) => [g.id, g]));

  return {
    body: {
      ...pagination,
      data: links.map((link) => {
        const genre = byId.get(link.genreId);
        return {
          id: link.genreId,
          name: genre?.name ?? "",
          artUrl: artUrl(genre?.albumArtMd5),
          songCount: link.songCount, // artist-scoped
          chartCount: genre?.chartCount ?? 0, // global
        };
      }),
    },
  };
};
