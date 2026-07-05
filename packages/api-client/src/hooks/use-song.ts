import type { SearchSong } from "@fretwork/contract";
import type { UseQueryResult } from "@tanstack/react-query";
import { useDetailQuery } from "./use-detail";

/** `GET /v1/songs/:songKey` — one song with its charts (download URLs), links, and metadata. The
 *  songKey is URL-encoded (it can contain `|` and other separators). */
export const useSong = (songKey: string): UseQueryResult<SearchSong> =>
  useDetailQuery(
    ["song", songKey],
    `/v1/songs/${encodeURIComponent(songKey)}`,
    !!songKey,
  );
