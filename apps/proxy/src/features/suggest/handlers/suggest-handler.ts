import type { SuggestResponse } from "@fretwork/contract";
import { InternalServerError } from "@lindorm/errors";
import type { ServerHandler } from "../../../types/context.js";
import { resolveItems, suggestItems } from "../queries/suggest-items.js";
import { suggestRequestSchema } from "../schemas/suggest-request.js";

/**
 * `GET /v1/suggest/:kind` — names for the search page's multi-select facets (artist / album / genre /
 * author / source). Typeahead (`?q=`) ranks by popularity; resolve (`?ids=`) hydrates chip names from
 * an id-only search URL. `{id,name,songs}[]`.
 */
export const suggestHandler: ServerHandler<
  typeof suggestRequestSchema,
  SuggestResponse
> = async (ctx) => {
  if (!ctx.db)
    throw new InternalServerError("Proteus source not configured", {
      code: "proteus_not_configured",
    });

  const { kind, q, ids, limit } = ctx.data;
  // ids (resolve) takes precedence when present; else typeahead. The schema guarantees one is set.
  if (ids.length > 0) return { body: await resolveItems(ctx.db, kind, ids) };
  return { body: await suggestItems(ctx.db, kind, q ?? "", limit) };
};
