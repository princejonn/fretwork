import type { SetlistsResponse } from "@fretwork/contract";
import { keepPreviousData, useQuery, type UseQueryResult } from "@tanstack/react-query";
import { useApiClient } from "../provider";
import { SEARCH_CACHE } from "./search-query-options";

/** `POST /v1/search/setlists` — relevance name-search over setlists (exact → prefix → contains →
 *  fuzzy). Pure: no settings filter. `enabled` + a non-empty query gate the request; `page` steps
 *  through the 20-per-page relevance results (local section paging on the search page). */
export const useSearchSetlists = (
  query: string,
  enabled = true,
  page = 1,
): UseQueryResult<SetlistsResponse> => {
  const client = useApiClient();
  const q = query.trim();
  return useQuery({
    queryKey: ["search", "setlists", q, page],
    queryFn: async () =>
      (
        await client.post<SetlistsResponse>("/v1/search/setlists", {
          body: { query: q, page },
        })
      ).data,
    enabled: enabled && q.length > 0,
    placeholderData: keepPreviousData,
    ...SEARCH_CACHE,
  });
};
