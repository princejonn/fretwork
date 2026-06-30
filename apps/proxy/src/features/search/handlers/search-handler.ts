import { searchRequestSchema, type SearchResponse } from "@fretwork/contract";
import { InternalServerError } from "@lindorm/errors";
import type { ServerHandler } from "../../../types/context.js";
import { searchCacheKey } from "../queries/search-cache-key.js";
import { searchSongs } from "../queries/search-songs.js";

/**
 * `POST /v1/search` — the unified search. `useSchema(searchRequestSchema)` has
 * validated + defaulted `ctx.data` into a complete SearchRequest; searchSongs
 * runs the queryBuilder query + projection and returns the proteus paginated
 * envelope over SearchSong. Results are cached per page (best-effort, via
 * `ctx.cache` when mounted); a cache miss or absent cache just recomputes, and
 * an unsupported request throws before anything is cached.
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

  const key = searchCacheKey(ctx.data);
  const cached = await ctx.cache?.get<SearchResponse>(key);
  if (cached) return { body: cached };

  const body = await searchSongs(proteus, ctx.data);
  await ctx.cache?.set(key, body);
  return { body };
};
