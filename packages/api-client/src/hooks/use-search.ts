import type { SearchRequest, SearchResponse } from "@fretwork/contract";
import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import { useApiClient } from "../provider";

/** `POST /v1/search` — the unified song search (rich SearchSong results with charts + links). The
 *  body is sent camelCase and snake-cased by conduit; `enabled` gates on there being a query/filter. */
export const useSearch = (
  request: SearchRequest,
  enabled = true,
): UseQueryResult<SearchResponse> => {
  const client = useApiClient();
  return useQuery({
    queryKey: ["search", request],
    queryFn: async () =>
      (await client.post<SearchResponse>("/v1/search", { body: request })).data,
    enabled,
  });
};
