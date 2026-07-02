import { searchRequestSchema, type SearchResponse } from "@fretwork/contract";
import { InternalServerError } from "@lindorm/errors";
import type { ServerHandler } from "../../../types/context.js";
import { searchSongs } from "../queries/search-songs.js";

/**
 * `POST /v1/search` — the unified search. `useSchema(searchRequestSchema)` has
 * validated + defaulted `ctx.data` into a complete SearchRequest; searchSongs
 * runs the queryBuilder query + projection and returns the proteus paginated
 * envelope over SearchSong.
 */
export const searchHandler: ServerHandler<
  typeof searchRequestSchema,
  SearchResponse
> = async (ctx) => {
  const proteus = ctx.proteus;
  if (!proteus)
    throw new InternalServerError("Proteus source not configured", {
      code: "proteus_not_configured",
    });

  const body = await searchSongs(proteus, ctx.data);

  // Path + status are already logged; add the *why* — the query shape and what it
  // matched — so an unexpected result set is diagnosable without replaying it.
  ctx.logger.debug("search resolved", {
    query: ctx.data.query ?? null,
    sort: ctx.data.sort ?? "relevance",
    page: ctx.data.page,
    total: body.total,
    returned: body.data.length,
  });

  return { body };
};
