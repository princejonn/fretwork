import type { SongLyricsResponse } from "@fretwork/contract";
import { useCallback } from "react";
import { useApiClient } from "../provider";
import { getSongLyrics } from "../song-lyrics";

/**
 * Imperative fetcher for `GET /v1/songs/:songId/lyrics` — binds {@link getSongLyrics} to the injected
 * client. Triggered by a download, not by render, so it's a callback rather than a query (same shape
 * as `useFetchSongCharts`). Resolves null when the song has no lyrics.
 */
export const useFetchSongLyrics = (): ((
  songId: string,
) => Promise<SongLyricsResponse | null>) => {
  const client = useApiClient();
  return useCallback((songId: string) => getSongLyrics(client, songId), [client]);
};
