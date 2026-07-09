import type { ArtistsResponse } from "@fretwork/contract";
import { keepPreviousData, useQuery, type UseQueryResult } from "@tanstack/react-query";
import { useApiClient } from "../provider";
import { browseQuery, requiredKey, type BrowseListParams } from "./browse-params";

/** `GET /v1/artists` — the artist browse list. Optional `search` filters by name, `page` pages.
 *  Returns the contract's `ArtistsResponse` verbatim; no reshaping. */
export const useBrowseArtists = (
  params: BrowseListParams = {},
): UseQueryResult<ArtistsResponse> => {
  const client = useApiClient();
  return useQuery({
    queryKey: [
      "browse",
      "artists",
      params.search ?? null,
      params.prefix ?? null,
      params.sort ?? null,
      params.page ?? null,
      params.pageSize ?? null,
      ...requiredKey(params),
    ],
    queryFn: async () =>
      (await client.get<ArtistsResponse>("/v1/artists", browseQuery(params))).data,
    placeholderData: keepPreviousData,
  });
};
