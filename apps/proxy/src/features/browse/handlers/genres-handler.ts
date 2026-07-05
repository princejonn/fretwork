import type { GenresResponse } from "@fretwork/contract";
import { InternalServerError } from "@lindorm/errors";
import { escapeLike } from "../escape-like.js";
import { genresRequestSchema } from "../schemas/genres-request.js";
import { Genre } from "../../../proteus/postgres/entities/index.js";
import type { ServerHandler } from "../../../types/context.js";
import { artUrl } from "../../../utils/media-url.js";

/**
 * `GET /v1/genres` — the genre browse list, ordered by songCount (default),
 * chartCount, or name. Optional `search` filters by name (case-insensitive contains).
 */
export const genresHandler: ServerHandler<
  typeof genresRequestSchema,
  GenresResponse
> = async (ctx) => {
  const proteus = ctx.proteus;
  if (!proteus)
    throw new InternalServerError("Proteus source not configured", {
      code: "proteus_not_configured",
    });

  const { page, pageSize, order, dir, search } = ctx.data;
  const orderBy = { [order]: dir === "asc" ? "ASC" : "DESC", id: "ASC" } as Partial<
    Record<keyof Genre, "ASC" | "DESC">
  >;
  const criteria = search ? { name: { $ilike: `%${escapeLike(search)}%` } } : {};

  const { data, ...pagination } = await proteus
    .repository(Genre)
    .findPaginated(criteria, { order: orderBy, page, pageSize });

  return {
    body: {
      ...pagination,
      data: data.map((genre) => ({
        id: genre.id,
        name: genre.name,
        artUrl: artUrl(genre.albumArtMd5),
        songCount: genre.songCount,
        chartCount: genre.chartCount,
      })),
    },
  };
};
