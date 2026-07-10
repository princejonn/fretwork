import type { ArtistsResponse } from "@fretwork/contract";
import { keepPreviousData, useQuery, type UseQueryResult } from "@tanstack/react-query";
import { useApiClient } from "../provider";
import { SEARCH_CACHE } from "./search-query-options";

/** `POST /v1/search/artists` — relevance name-search over artists (exact → prefix → contains → fuzzy).
 *  Pure: no settings filter. `enabled` + a non-empty query gate the request; `page` steps through the
 *  20-per-page relevance results (local section paging on the search page). */
export const useSearchArtists = (
  query: string,
  enabled = true,
  page = 1,
): UseQueryResult<ArtistsResponse> => {
  const client = useApiClient();
  const q = query.trim();
  return useQuery({
    queryKey: ["search", "artists", q, page],
    queryFn: async () =>
      (
        await client.post<ArtistsResponse>("/v1/search/artists", {
          body: { query: q, page },
        })
      ).data,
    enabled: enabled && q.length > 0,
    placeholderData: keepPreviousData,
    ...SEARCH_CACHE,
  });
};
