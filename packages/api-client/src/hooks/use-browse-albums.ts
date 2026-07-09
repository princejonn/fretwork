import type { AlbumsResponse } from "@fretwork/contract";
import { keepPreviousData, useQuery, type UseQueryResult } from "@tanstack/react-query";
import { useApiClient } from "../provider";
import { browseQuery, requiredKey, type BrowseListParams } from "./browse-params";

/** `GET /v1/albums` — the album browse list. Optional `search` filters by name, `page` pages.
 *  Returns the contract's `AlbumsResponse` verbatim; no reshaping. */
export const useBrowseAlbums = (
  params: BrowseListParams = {},
): UseQueryResult<AlbumsResponse> => {
  const client = useApiClient();
  return useQuery({
    queryKey: [
      "browse",
      "albums",
      params.search ?? null,
      params.prefix ?? null,
      params.sort ?? null,
      params.page ?? null,
      params.pageSize ?? null,
      ...requiredKey(params),
    ],
    queryFn: async () =>
      (await client.get<AlbumsResponse>("/v1/albums", browseQuery(params))).data,
    placeholderData: keepPreviousData,
  });
};
