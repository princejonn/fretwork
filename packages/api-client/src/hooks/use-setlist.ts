import type { BrowseSetlist, SetlistSongsResponse } from "@fretwork/contract";
import type { UseQueryResult } from "@tanstack/react-query";
import { useDetailQuery } from "./use-detail";

/** `GET /v1/setlists/:id` — one setlist. */
export const useSetlist = (id: string): UseQueryResult<BrowseSetlist> =>
  useDetailQuery(["setlist", id], `/v1/setlists/${id}`, !!id);

/** `GET /v1/setlists/:id/songs` — this setlist's tracklist. */
export const useSetlistSongs = (id: string): UseQueryResult<SetlistSongsResponse> =>
  useDetailQuery(["setlist", id, "songs"], `/v1/setlists/${id}/songs`, !!id);
