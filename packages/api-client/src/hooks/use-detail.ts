import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import { useApiClient } from "../provider";

/** Shared detail/sub-list query: GET a path, return the contract body verbatim. `enabled` gates on a
 *  present id (e.g. a route param). No reshaping — the proxy owns the shape. */
export const useDetailQuery = <T>(
  queryKey: unknown[],
  path: string,
  enabled = true,
): UseQueryResult<T> => {
  const client = useApiClient();
  return useQuery({
    queryKey,
    queryFn: async () => (await client.get<T>(path)).data,
    enabled,
  });
};
