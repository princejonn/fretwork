import type { GenresResponse } from "@fretwork/contract";
import { keepPreviousData, useQuery, type UseQueryResult } from "@tanstack/react-query";
import { useApiClient } from "../provider";

/** `POST /v1/search/genres` — relevance name-search over genres (exact → prefix → contains → fuzzy).
 *  Pure: no settings filter. `enabled` + a non-empty query gate the request; the server defaults to
 *  page 1 / 20 results. */
export const useSearchGenres = (
  query: string,
  enabled = true,
): UseQueryResult<GenresResponse> => {
  const client = useApiClient();
  const q = query.trim();
  return useQuery({
    queryKey: ["search", "genres", q],
    queryFn: async () =>
      (await client.post<GenresResponse>("/v1/search/genres", { body: { query: q } }))
        .data,
    enabled: enabled && q.length > 0,
    placeholderData: keepPreviousData,
  });
};
