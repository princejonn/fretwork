import type { GenresResponse } from "@fretwork/contract";
import { keepPreviousData, useQuery, type UseQueryResult } from "@tanstack/react-query";
import { useApiClient } from "../provider";
import { browseQuery, type BrowseListParams } from "./browse-params";

/** `GET /v1/genres` — the genre browse list. Optional `search` filters by name, `page` pages.
 *  Returns the contract's `GenresResponse` verbatim; no reshaping. */
export const useBrowseGenres = (
  params: BrowseListParams = {},
): UseQueryResult<GenresResponse> => {
  const client = useApiClient();
  return useQuery({
    queryKey: [
      "browse",
      "genres",
      params.search ?? null,
      params.order ?? null,
      params.dir ?? null,
      params.page ?? null,
      params.pageSize ?? null,
    ],
    queryFn: async () =>
      (await client.get<GenresResponse>("/v1/genres", browseQuery(params))).data,
    placeholderData: keepPreviousData,
  });
};
