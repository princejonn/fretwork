import type { SetlistsResponse } from "@fretwork/contract";
import { keepPreviousData, useQuery, type UseQueryResult } from "@tanstack/react-query";
import { useApiClient } from "../provider";

/** `POST /v1/search/setlists` — relevance name-search over setlists (exact → prefix → contains →
 *  fuzzy). Pure: no settings filter. `enabled` + a non-empty query gate the request; the server
 *  defaults to page 1 / 20 results. */
export const useSearchSetlists = (
  query: string,
  enabled = true,
): UseQueryResult<SetlistsResponse> => {
  const client = useApiClient();
  const q = query.trim();
  return useQuery({
    queryKey: ["search", "setlists", q],
    queryFn: async () =>
      (await client.post<SetlistsResponse>("/v1/search/setlists", { body: { query: q } }))
        .data,
    enabled: enabled && q.length > 0,
    placeholderData: keepPreviousData,
  });
};
