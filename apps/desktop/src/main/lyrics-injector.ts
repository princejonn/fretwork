import type {
  LyricsInjectRequest,
  LyricsInjectResult,
  LyricsRemoveResult,
} from "@fretwork/platform";
import { errorMessage, injectLyrics, removeLyrics } from "./lyrics";
import { mapPool } from "./map-pool";

// Injection is read + parse + rewrite of one notes file — cheap, but a full library is thousands of
// folders, so keep the same modest concurrency the scanner uses rather than opening them all at once.
const CONCURRENCY = 6;

/**
 * Inject lyrics into charts ALREADY INSTALLED in the library — the ones that never went through our
 * downloader (a Bridge library, a hand-copied pack), so download-time injection never saw them.
 *
 * The host is dumb: the renderer resolves the LRC (proxy), picks the charts (skipping any whose
 * `hasLyrics` is set — injection replaces the notes file's lyric events, so a chart with the charter's
 * own words must never be sent here) and supplies the per-chart `offsetMs`; we just write.
 *
 * Resilient by construction: one result per request, in request order, and a chart that blows up (a
 * corrupt `.mid`, a read-only folder, a path that vanished since the scan) is reported as `failed`
 * without taking the rest of the batch with it. `injectLyrics` never throws — the try/catch is the
 * belt-and-braces for a malformed request (e.g. a missing `path`).
 */
export const injectLyricsBatch = (
  requests: LyricsInjectRequest[],
): Promise<LyricsInjectResult[]> =>
  mapPool(requests, CONCURRENCY, async ({ path, lrc, offsetMs }) => {
    try {
      const result = await injectLyrics({ folder: path, lrc, offsetMs });
      return {
        path,
        injected: result.status === "injected" || result.status === "partial",
        status: result.status,
        message: result.failures[0]?.message,
      };
    } catch (err) {
      return {
        path,
        injected: false,
        status: "failed" as const,
        message: errorMessage(err),
      };
    }
  });

/**
 * Undo an injection: strip the lyrics WE wrote from each chart folder — the escape hatch for lyrics that
 * landed out of sync (an LRC is timed to the commercial recording, a chart's audio is a different rip),
 * and the first half of a re-inject with a corrected `offsetMs`.
 *
 * A charter's OWN vocals chart is never removed: `removeLyrics` refuses a `PART VOCALS` track that holds
 * a real melody and reports `not-ours`, leaving the folder untouched.
 *
 * Same resilience as the injection batch: one result per path, in request order, bounded concurrency,
 * and one bad chart never aborts the rest.
 */
export const removeLyricsBatch = (paths: string[]): Promise<LyricsRemoveResult[]> =>
  mapPool(paths, CONCURRENCY, async (path) => {
    try {
      const result = await removeLyrics({ folder: path });
      return {
        path,
        removed: result.status === "removed" || result.status === "partial",
        status: result.status,
        message: result.failures[0]?.message,
      };
    } catch (err) {
      return {
        path,
        removed: false,
        status: "failed" as const,
        message: errorMessage(err),
      };
    }
  });
