import type { AuthorsResponse } from "@fretwork/contract";
import { buildOrder } from "../utils/build-order.js";
import { InternalServerError } from "@lindorm/errors";
import { Author } from "../../../proteus/postgres/entities/index.js";
import type { ServerHandler } from "../../../types/context.js";
import { nameFilter } from "../utils/name-filter.js";
import { authorsRequestSchema } from "../schemas/authors-request.js";

/**
 * `GET /v1/authors` — the author (charter) browse list, ordered by chartCount
 * (default) or name, optionally narrowed to official/community. A direct cached
 * paginated repository read.
 */
export const authorsHandler: ServerHandler<
  typeof authorsRequestSchema,
  AuthorsResponse
> = async (ctx) => {
  const proteus = ctx.proteus;
  if (!proteus)
    throw new InternalServerError("Proteus source not configured", {
      code: "proteus_not_configured",
    });

  const { page, pageSize, sort, official, search } = ctx.data;
  const orderBy = buildOrder(sort);
  const criteria = {
    ...(official === undefined ? {} : { isOfficial: official }),
    ...(search ? nameFilter(search) : {}),
  };

  const { data, ...pagination } = await proteus
    .repository(Author)
    .findPaginated(criteria, { order: orderBy, page, pageSize });

  return {
    body: {
      ...pagination,
      data: data.map((author) => ({
        id: author.id,
        name: author.name,
        chartCount: author.chartCount,
        isOfficial: author.isOfficial,
      })),
    },
  };
};
