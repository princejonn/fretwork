import type { SetlistsResponse } from "@fretwork/contract";
import { keepPreviousData, useQuery, type UseQueryResult } from "@tanstack/react-query";
import { useApiClient } from "../provider";
import { browseQuery, type BrowseListParams } from "./browse-params";

/** `GET /v1/setlists` — the top-level setlist browse list. Optional `search` filters by name,
 *  `page` pages. Returns the contract's `SetlistsResponse` verbatim; no reshaping. */
export const useBrowseSetlists = (
  params: BrowseListParams = {},
): UseQueryResult<SetlistsResponse> => {
  const client = useApiClient();
  return useQuery({
    queryKey: [
      "browse",
      "setlists",
      params.search ?? null,
      params.prefix ?? null,
      params.sort ?? null,
      params.page ?? null,
      params.pageSize ?? null,
      params.category ?? null,
    ],
    queryFn: async () =>
      (await client.get<SetlistsResponse>("/v1/setlists", browseQuery(params))).data,
    placeholderData: keepPreviousData,
  });
};
