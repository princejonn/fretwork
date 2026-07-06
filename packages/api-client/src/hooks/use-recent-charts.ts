import type { RecentChartsResponse } from "@fretwork/contract";
import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import { useApiClient } from "../provider";

/** `GET /v1/charts/recent` — the newest-updated charts (the home "Recently updated" row). Returns
 *  the contract's `RecentChartsResponse` verbatim. */
export const useRecentCharts = (pageSize = 18): UseQueryResult<RecentChartsResponse> => {
  const client = useApiClient();
  return useQuery({
    queryKey: ["charts", "recent", pageSize],
    queryFn: async () =>
      (
        await client.get<RecentChartsResponse>("/v1/charts/recent", {
          query: { pageSize },
        })
      ).data,
  });
};
