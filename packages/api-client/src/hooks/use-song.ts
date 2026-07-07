import type { SearchSong } from "@fretwork/contract";
import type { UseQueryResult } from "@tanstack/react-query";
import { useDetailQuery } from "./use-detail";

/** `GET /v1/songs/:songId` — one song with its charts (download URLs), links, and metadata, keyed by
 *  the song's stable lindorm id. */
export const useSong = (songId: string): UseQueryResult<SearchSong> =>
  useDetailQuery(["song", songId], `/v1/songs/${encodeURIComponent(songId)}`, !!songId);
