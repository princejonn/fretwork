import type { ArtistsResponse } from "@fretwork/contract";
import { keepPreviousData, useQuery, type UseQueryResult } from "@tanstack/react-query";
import { useApiClient } from "../provider";

/** `POST /v1/search/artists` — relevance name-search over artists (exact → prefix → contains → fuzzy).
 *  Pure: no settings filter. `enabled` + a non-empty query gate the request; the server defaults to
 *  page 1 / 20 results. */
export const useSearchArtists = (
  query: string,
  enabled = true,
): UseQueryResult<ArtistsResponse> => {
  const client = useApiClient();
  const q = query.trim();
  return useQuery({
    queryKey: ["search", "artists", q],
    queryFn: async () =>
      (await client.post<ArtistsResponse>("/v1/search/artists", { body: { query: q } }))
        .data,
    enabled: enabled && q.length > 0,
    placeholderData: keepPreviousData,
  });
};
