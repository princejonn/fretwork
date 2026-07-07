import type { AllAuthorsResponse } from "@fretwork/contract";
import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import { useApiClient } from "../provider";

/** `GET /v1/authors-all` — the complete author list (cached server-side). The settings author-priority
 *  picker loads it once and filters/sorts locally; stable within a session. */
export const useAllAuthors = (): UseQueryResult<AllAuthorsResponse> => {
  const client = useApiClient();
  return useQuery({
    queryKey: ["authors-all"],
    queryFn: async () => (await client.get<AllAuthorsResponse>("/v1/authors-all")).data,
    staleTime: Infinity,
    gcTime: Infinity,
  });
};
