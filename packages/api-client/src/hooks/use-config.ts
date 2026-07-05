import type { ConfigResponse } from "@fretwork/contract";
import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import { useApiClient } from "../provider";

/** `GET /v1/config` — the bootstrap vocab (instruments, difficulties, flags, sort options, issue
 *  codes …) that drives the filter UI. Seeded + immutable within a session, so it never goes stale;
 *  returns the contract's `ConfigResponse` verbatim. */
export const useConfig = (): UseQueryResult<ConfigResponse> => {
  const client = useApiClient();
  return useQuery({
    queryKey: ["config"],
    queryFn: async () => (await client.get<ConfigResponse>("/v1/config")).data,
    staleTime: Infinity,
    gcTime: Infinity,
  });
};
