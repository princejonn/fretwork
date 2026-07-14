import type { LyricsInjectRequest, LyricsInjectResult } from "@fretwork/platform";
import { injectLyrics } from "./lyrics";
import { mapPool } from "./map-pool";

// Injection is read + parse + rewrite of one notes file — cheap, but a full library is thousands of
// folders, so keep the same modest concurrency the scanner uses rather than opening them all at once.
const CONCURRENCY = 6;

const message = (err: unknown): string =>
  err instanceof Error ? err.message : String(err);

/**
 * Inject lyrics into charts ALREADY INSTALLED in the library — the ones that never went through our
 * downloader (a Bridge library, a hand-copied pack), so download-time injection never saw them.
 *
 * The host is dumb: the renderer resolves the LRC (proxy) and picks the charts (skipping any whose
 * `hasLyrics` is set — injection replaces the notes file's lyric events, so a chart with the charter's
 * own words must never be sent here); we just write.
 *
 * Resilient by construction: one result per request, in request order, and a chart that blows up (a
 * corrupt `.mid`, a read-only folder, a path that vanished since the scan) is reported as `failed`
 * without taking the rest of the batch with it. `injectLyrics` never throws — the try/catch is the
 * belt-and-braces for a malformed request (e.g. a missing `path`).
 */
export const injectLyricsBatch = (
  requests: LyricsInjectRequest[],
): Promise<LyricsInjectResult[]> =>
  mapPool(requests, CONCURRENCY, async ({ path, lrc }) => {
    try {
      const result = await injectLyrics({ folder: path, lrc });
      return {
        path,
        injected: result.status === "injected" || result.status === "partial",
        status: result.status,
        message: result.failures[0]?.message,
      };
    } catch (err) {
      return { path, injected: false, status: "failed" as const, message: message(err) };
    }
  });
