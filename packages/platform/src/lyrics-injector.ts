/**
 * Injects synced lyrics (LRC) into charts ALREADY INSTALLED in the local library — the ones that never
 * went through our downloader (a Bridge library, a hand-copied pack), which the download-time injection
 * can't reach. Desktop-only (it rewrites the chart's notes file); web has no implementation, so its
 * absence gates the "add lyrics to my library" UI off.
 *
 * The host is DUMB: it takes a folder path + the LRC text and writes. The CALLER resolves the lyrics
 * (proxy `GET /v1/songs/:songId/lyrics`) and decides WHICH charts to inject — in particular it must skip
 * charts whose `ScannedLibraryChart.hasLyrics` is true, since injection replaces the notes file's lyric
 * events and would drop the charter's own words.
 */

/** One chart to inject into. */
export interface LyricsInjectRequest {
  /** Absolute path of the installed chart FOLDER (`ScannedLibraryChart.path`). */
  path: string;
  /** The LRC text (the proxy's `syncedLyrics`). */
  lrc: string;
}

/** What became of one chart's injection. */
export type LyricsInjectStatus =
  /** Every notes file in the folder got the lyrics. */
  | "injected"
  /** At least one notes file got them, at least one failed (e.g. a corrupt `.mid` beside a good `.chart`). */
  | "partial"
  /** The LRC carried no timed lines — nothing to inject, nothing written. */
  | "no-lyrics"
  /** The folder holds neither a `.chart` nor a `.mid`. */
  | "no-chart-file"
  /** The folder (or every notes file in it) could not be read/written. */
  | "failed";

/** The outcome for ONE chart. One result per request, in request order — a chart that fails never takes
 *  the rest of the batch with it. */
export interface LyricsInjectResult {
  /** Echoes the request's folder path, so a caller can match results back to charts. */
  path: string;
  /** True when the chart's notes file(s) now carry the lyrics (`injected` or `partial`). */
  injected: boolean;
  /** Why it worked / why it didn't — the reason to show when `injected` is false. */
  status: LyricsInjectStatus;
  /** The first failure's message (`partial` / `failed`), for the UI + logs. Absent when nothing failed. */
  message?: string;
}

export interface LyricsInjector {
  /** Inject the given LRC into each chart folder. Resolves to one {@link LyricsInjectResult} per request,
   *  in request order; never rejects for a per-chart failure. */
  inject(requests: LyricsInjectRequest[]): Promise<LyricsInjectResult[]>;
}
