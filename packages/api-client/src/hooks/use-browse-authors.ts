import type { AuthorsResponse } from "@fretwork/contract";
import { keepPreviousData, useQuery, type UseQueryResult } from "@tanstack/react-query";
import { useApiClient } from "../provider";
import { browseQuery, type BrowseListParams } from "./browse-params";

/** `GET /v1/authors` — the author (charter) browse list. Optional `search` filters by name (the
 *  settings author-priority autocomplete uses this). Returns `AuthorsResponse` verbatim. */
export const useBrowseAuthors = (
  params: BrowseListParams = {},
): UseQueryResult<AuthorsResponse> => {
  const client = useApiClient();
  return useQuery({
    queryKey: [
      "browse",
      "authors",
      params.search ?? null,
      params.prefix ?? null,
      params.sort ?? null,
      params.page ?? null,
      params.pageSize ?? null,
    ],
    queryFn: async () =>
      (await client.get<AuthorsResponse>("/v1/authors", browseQuery(params))).data,
    placeholderData: keepPreviousData,
  });
};
