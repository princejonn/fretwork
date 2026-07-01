import type { BrowseAuthor } from "@fretwork/contract";
import { InternalServerError, NotFoundError } from "@lindorm/errors";
import { Author } from "../../../proteus/postgres/entities/index.js";
import type { ServerHandler } from "../../../types/context.js";
import { authorRequestSchema } from "../schemas/author-request.js";

/** `GET /v1/authors/:authorId` — a single author by id; 404 when unknown. */
export const authorHandler: ServerHandler<
  typeof authorRequestSchema,
  BrowseAuthor
> = async (ctx) => {
  const proteus = ctx.proteus;
  if (!proteus)
    throw new InternalServerError("Proteus source not configured", {
      code: "proteus_not_configured",
    });

  const { authorId } = ctx.data;
  const author = await proteus.repository(Author).findOne({ id: authorId });
  if (!author) {
    throw new NotFoundError("Author not found", {
      code: "author_not_found",
      data: { authorId },
    });
  }

  return {
    body: {
      id: author.id,
      name: author.name,
      chartCount: author.chartCount,
      isOfficial: author.isOfficial,
    },
  };
};
