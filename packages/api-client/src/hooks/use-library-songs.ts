import type { SongsResponse } from "@fretwork/contract";
import { keepPreviousData, useQuery, type UseQueryResult } from "@tanstack/react-query";
import { useApiClient } from "../provider";

/** `POST /v1/library/songs` — hydrate a page of the desktop Library's owned songs (resolved from the
 *  local scan) as browse cards. `songIds` comes from the `LibraryProvider`; `keepPreviousData` holds the
 *  current page while the next loads. Disabled (no request) when nothing's owned yet. */
export const useLibrarySongs = (
  songIds: string[],
  page = 1,
  pageSize = 100,
): UseQueryResult<SongsResponse> => {
  const client = useApiClient();
  return useQuery({
    // songIds changes only on a re-scan; include it so a changed library refetches.
    queryKey: ["library", "songs", songIds, page, pageSize],
    queryFn: async () =>
      (
        await client.post<SongsResponse>("/v1/library/songs", {
          body: { songIds, page, pageSize },
        })
      ).data,
    enabled: songIds.length > 0,
    placeholderData: keepPreviousData,
  });
};
