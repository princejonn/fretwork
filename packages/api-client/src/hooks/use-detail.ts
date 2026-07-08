import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import { useApiClient } from "../provider";

/** Shared detail/sub-list query: GET a path, return the contract body verbatim. `enabled` gates on a
 *  present id (e.g. a route param). Optional `query` carries request params (e.g. the opinionated
 *  browse filter); fold the same values into `queryKey` so a change refetches. No reshaping — the
 *  proxy owns the shape. */
export const useDetailQuery = <T>(
  queryKey: unknown[],
  path: string,
  enabled = true,
  query?: Record<string, string | number>,
): UseQueryResult<T> => {
  const client = useApiClient();
  return useQuery({
    queryKey,
    queryFn: async () =>
      (
        await client.get<T>(
          path,
          query && Object.keys(query).length ? { query } : undefined,
        )
      ).data,
    enabled,
  });
};
