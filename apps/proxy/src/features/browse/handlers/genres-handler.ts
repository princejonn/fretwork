import type { GenresResponse } from "@fretwork/contract";
import { buildOrder } from "../build-order.js";
import { InternalServerError } from "@lindorm/errors";
import { nameFilter } from "../name-filter.js";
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

  const { page, pageSize, sort, search } = ctx.data;
  const orderBy = buildOrder(sort);
  const criteria = search ? nameFilter(search) : {};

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
