import type { AlbumsResponse } from "@fretwork/contract";
import { keepPreviousData, useQuery, type UseQueryResult } from "@tanstack/react-query";
import { useApiClient } from "../provider";

/** `POST /v1/search/albums` — relevance name-search over albums (exact → prefix → contains → fuzzy).
 *  Pure: no settings filter. `enabled` + a non-empty query gate the request; the server defaults to
 *  page 1 / 20 results. */
export const useSearchAlbums = (
  query: string,
  enabled = true,
): UseQueryResult<AlbumsResponse> => {
  const client = useApiClient();
  const q = query.trim();
  return useQuery({
    queryKey: ["search", "albums", q],
    queryFn: async () =>
      (await client.post<AlbumsResponse>("/v1/search/albums", { body: { query: q } }))
        .data,
    enabled: enabled && q.length > 0,
    placeholderData: keepPreviousData,
  });
};
