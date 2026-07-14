import type {
  LibraryLyricsAvailableResponse,
  LibraryLyricsResponse,
} from "@fretwork/contract";
import type { ApiClient } from "./api-client";

/** The server caps a batch at 200 ids; chunk larger libraries (same ceiling as `POST /v1/songs/charts`). */
const CHUNK = 200;

/**
 * `POST /v1/library/lyrics` — the injectable lyrics for songs the user ALREADY has installed: scan →
 * `POST /v1/library/resolve` → these song ids → inject.
 *
 * A plain function, not a hook: the desktop runs this from an event handler (an "add lyrics to my
 * library" action), not from render. `useFetchLibraryLyrics` binds it to the injected client.
 *
 * **Songs without usable lyrics are simply ABSENT from the response** — no nulls, no 404 (coverage is
 * partial, so most libraries get lyrics for only some songs). So `result.length` vs `songIds.length` is
 * "we have lyrics for N of them", and every non-2xx really is a failure: this deliberately maps NOTHING
 * to an empty result. (If it ever needed to swallow a status, it would key on `err.status` — never
 * `instanceof NotFoundError`; see `getSongLyrics`.)
 */
export const getLibraryLyrics = async (
  client: ApiClient,
  songIds: string[],
): Promise<LibraryLyricsResponse> => {
  const out: LibraryLyricsResponse = [];
  for (let i = 0; i < songIds.length; i += CHUNK) {
    const chunk = songIds.slice(i, i + CHUNK);
    // the request schema requires min(1) — an empty batch is a no-op, not a 400
    if (!chunk.length) continue;
    const res = await client.post<LibraryLyricsResponse>("/v1/library/lyrics", {
      body: { songIds: chunk },
    });
    out.push(...res.data);
  }
  return out;
};

/**
 * `POST /v1/library/lyrics/available` — of these owned songs, which can we actually inject lyrics into?
 * Ids only, no LRC.
 *
 * The Library page asks this on load so the "Add lyrics (N)" action can be HONEST: it only appears when
 * there's something we can really do, and N is the number of charts we can really fix. Counting via
 * {@link getLibraryLyrics} instead would move every LRC blob (multi-KB each) across on every page load.
 */
export const getAvailableLibraryLyrics = async (
  client: ApiClient,
  songIds: string[],
): Promise<LibraryLyricsAvailableResponse> => {
  const out: LibraryLyricsAvailableResponse = [];
  for (let i = 0; i < songIds.length; i += CHUNK) {
    const chunk = songIds.slice(i, i + CHUNK);
    if (!chunk.length) continue;
    const res = await client.post<LibraryLyricsAvailableResponse>(
      "/v1/library/lyrics/available",
      { body: { songIds: chunk } },
    );
    out.push(...res.data);
  }
  return out;
};
