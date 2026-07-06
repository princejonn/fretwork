import type { SetlistDetail, SetlistSongsResponse } from "@fretwork/contract";
import {
  keepPreviousData,
  useQueries,
  useQuery,
  type UseQueryResult,
} from "@tanstack/react-query";
import { useApiClient } from "../provider";
import { useDetailQuery } from "./use-detail";

/** `GET /v1/setlists/:id` — one setlist plus its children (role sub-lists; empty for a child/leaf). */
export const useSetlist = (id: string): UseQueryResult<SetlistDetail> =>
  useDetailQuery(["setlist", id], `/v1/setlists/${id}`, !!id);

/** `GET /v1/setlists/:id/songs` — this setlist's tracklist, paged (a leaf/child can be large). */
export const useSetlistSongs = (
  id: string,
  page = 1,
  pageSize = 100,
): UseQueryResult<SetlistSongsResponse> => {
  const client = useApiClient();
  return useQuery({
    queryKey: ["setlist", id, "songs", page, pageSize],
    queryFn: async () =>
      (
        await client.get<SetlistSongsResponse>(`/v1/setlists/${id}/songs`, {
          query: { page, pageSize },
        })
      ).data,
    enabled: !!id,
    placeholderData: keepPreviousData,
  });
};

/** The first `pageSize` songs of each child, in parallel — backs a parent's role-section previews.
 *  One query per child id (useQueries handles the dynamic count). */
export const useSetlistPreviews = (
  ids: string[],
  pageSize = 12,
): Array<UseQueryResult<SetlistSongsResponse>> => {
  const client = useApiClient();
  return useQueries({
    queries: ids.map((id) => ({
      queryKey: ["setlist", id, "songs", "preview", pageSize],
      queryFn: async () =>
        (
          await client.get<SetlistSongsResponse>(`/v1/setlists/${id}/songs`, {
            query: { pageSize },
          })
        ).data,
    })),
  });
};
