import type {
  LibraryLyricsAvailableResponse,
  LibraryLyricsResponse,
} from "@fretwork/contract";
import { useCallback } from "react";
import { getAvailableLibraryLyrics, getLibraryLyrics } from "../library-lyrics";
import { useApiClient } from "../provider";

/**
 * Imperative fetcher for `POST /v1/library/lyrics` — binds {@link getLibraryLyrics} to the injected
 * client. Triggered by an "add lyrics to my installed charts" action, not by render, so it's a callback
 * rather than a query (same shape as `useFetchSongLyrics` / `useFetchSongCharts`). Chunks to the
 * server's 200-id cap; songs without usable lyrics are absent from the result.
 */
export const useFetchLibraryLyrics = (): ((
  songIds: string[],
) => Promise<LibraryLyricsResponse>) => {
  const client = useApiClient();
  return useCallback((songIds: string[]) => getLibraryLyrics(client, songIds), [client]);
};

/**
 * Imperative fetcher for `POST /v1/library/lyrics/available` — which of these owned songs can we actually
 * inject lyrics into? Ids only. The Library page asks on load so its "Add lyrics (N)" action only shows
 * when there's something real to do, with a truthful N.
 */
export const useFetchAvailableLibraryLyrics = (): ((
  songIds: string[],
) => Promise<LibraryLyricsAvailableResponse>) => {
  const client = useApiClient();
  return useCallback(
    (songIds: string[]) => getAvailableLibraryLyrics(client, songIds),
    [client],
  );
};
