import type { SearchRequest, SearchResponse } from "@fretwork/contract";
import { keepPreviousData, useQuery, type UseQueryResult } from "@tanstack/react-query";
import { useApiClient } from "../provider";
import { SEARCH_CACHE } from "./search-query-options";

/** `POST /v1/search/songs` — the unified song search. Results are lean SearchSong cards (narrow
 *  per-chart data, like the browse lists); the full chart/download surface is on `GET /v1/songs/:id`.
 *  The body is sent camelCase and snake-cased by conduit; `enabled` gates on there being a
 *  query/filter. `keepPreviousData` holds the current page while the next loads. */
export const useSearchSongs = (
  request: SearchRequest,
  enabled = true,
): UseQueryResult<SearchResponse> => {
  const client = useApiClient();
  return useQuery({
    queryKey: ["search", "songs", request],
    queryFn: async () =>
      (await client.post<SearchResponse>("/v1/search/songs", { body: request })).data,
    enabled,
    placeholderData: keepPreviousData,
    ...SEARCH_CACHE,
  });
};
