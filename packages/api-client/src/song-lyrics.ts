import type { SongLyricsResponse } from "@fretwork/contract";
import type { LindormError } from "@lindorm/errors";
import type { ApiClient } from "./api-client";

/**
 * ⚠ Match on `status`, NOT `instanceof NotFoundError`. Conduit reconstructs the proxy's error into a
 * real `@lindorm/errors` instance, but the class it constructs comes from ITS copy of the module —
 * under vitest that is a different module instance than the one this file would import, so
 * `instanceof` is false even though `constructor.name` is "NotFoundError" (verified). `status` is on
 * `LindormError` and survives the boundary.
 */
const isNotFound = (err: unknown): boolean =>
  (err as LindormError | undefined)?.status === 404;

/**
 * `GET /v1/songs/:songId/lyrics` — one song's LRCLIB lyrics, or null when we have none.
 *
 * A plain function, not a hook: the desktop client fetches lyrics IMPERATIVELY at download time (in
 * the download pipeline, alongside the .sng), so this must be callable outside React's render cycle.
 * `useSongLyrics` wraps it for the render-bound case.
 *
 * **Coverage is partial, so "no lyrics" is the normal case, not an error** — the proxy 404s and we map
 * that to `null`. Every other failure (network, 5xx) still throws, so a real outage can't be mistaken
 * for a song without lyrics.
 */
export const getSongLyrics = async (
  client: ApiClient,
  songId: string,
): Promise<SongLyricsResponse | null> => {
  try {
    const res = await client.get<SongLyricsResponse>(
      `/v1/songs/${encodeURIComponent(songId)}/lyrics`,
    );
    return res.data;
  } catch (err) {
    if (isNotFound(err)) return null;
    throw err;
  }
};
