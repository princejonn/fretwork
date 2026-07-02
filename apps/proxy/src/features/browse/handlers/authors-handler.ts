import type { AuthorsResponse } from "@fretwork/contract";
import { InternalServerError } from "@lindorm/errors";
import { Author } from "../../../proteus/postgres/entities/index.js";
import type { ServerHandler } from "../../../types/context.js";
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

  const { page, pageSize, order, dir, official } = ctx.data;
  const orderBy = { [order]: dir === "asc" ? "ASC" : "DESC", id: "ASC" } as Partial<
    Record<keyof Author, "ASC" | "DESC">
  >;
  const criteria = official === undefined ? {} : { isOfficial: official };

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
