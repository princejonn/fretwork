import type { SuggestResponse } from "@fretwork/contract";
import { InternalServerError } from "@lindorm/errors";
import type { ServerHandler } from "../../../types/context.js";
import { suggestItems } from "../queries/suggest-items.js";
import { suggestRequestSchema } from "../schemas/suggest-request.js";

/**
 * `GET /v1/suggest/:kind` — typeahead names for the search page's multi-select autocompletes
 * (artist / album / genre / author / source). A plain popularity-ranked `string[]`, nothing else.
 */
export const suggestHandler: ServerHandler<
  typeof suggestRequestSchema,
  SuggestResponse
> = async (ctx) => {
  if (!ctx.db)
    throw new InternalServerError("Proteus source not configured", {
      code: "proteus_not_configured",
    });

  const { kind, q, limit } = ctx.data;
  return { body: await suggestItems(ctx.db, kind, q, limit) };
};
