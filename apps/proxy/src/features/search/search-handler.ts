import { searchRequestSchema, type SearchResponse } from "@fretwork/contract";
import type { ServerHandler } from "../../types/context.js";

/**
 * `POST /search` — the unified search. Request is validated + defaulted by
 * `useSchema(searchRequestSchema)`, so `ctx.data` is a complete SearchRequest.
 *
 * STUB: returns an empty proteus-shaped page echoing the requested pagination.
 * The real routing (query → Typesense, else → Postgres `findPaginated`) and the
 * Song→SearchSong projection land once the loader has populated the catalog.
 */
export const searchHandler: ServerHandler<typeof searchRequestSchema> = async (ctx) => {
  const { page, pageSize } = ctx.data;

  const body: SearchResponse = {
    data: [],
    total: 0,
    page,
    pageSize,
    totalPages: 0,
    hasMore: false,
  };

  return { body };
};
