import type { SuggestKind, SuggestResponse } from "@fretwork/contract";
import { keepPreviousData, useQuery, type UseQueryResult } from "@tanstack/react-query";
import { useApiClient } from "../provider";

/**
 * `GET /v1/suggest/:kind` typeahead — `{id,name,songs}[]` ranked by song count. Enabled only at ≥2
 * (trimmed) chars; the caller debounces `query`. `keepPreviousData` holds the last list while the next
 * loads (no flicker), and results are stable within a session (the endpoint caches too).
 */
export const useSuggest = (
  kind: SuggestKind,
  query: string,
): UseQueryResult<SuggestResponse> => {
  const client = useApiClient();
  const q = query.trim();
  return useQuery({
    queryKey: ["suggest", kind, q],
    queryFn: async () =>
      (await client.get<SuggestResponse>(`/v1/suggest/${kind}`, { query: { q } })).data,
    enabled: q.length >= 2,
    placeholderData: keepPreviousData,
    staleTime: 5 * 60_000,
  });
};

/**
 * `GET /v1/suggest/:kind?ids=…` — resolve `{id,name,songs}` for a set of ids so the search facet chips
 * can show names when the URL carries only ids (id-only search links). Enabled only with ids; the ids
 * join into the query key so it caches per selection.
 */
export const useResolveSuggest = (
  kind: SuggestKind,
  ids: string[],
): UseQueryResult<SuggestResponse> => {
  const client = useApiClient();
  const key = ids.join(",");
  return useQuery({
    queryKey: ["suggest-resolve", kind, key],
    queryFn: async () =>
      (await client.get<SuggestResponse>(`/v1/suggest/${kind}`, { query: { ids: key } }))
        .data,
    enabled: ids.length > 0,
    staleTime: 5 * 60_000,
  });
};
