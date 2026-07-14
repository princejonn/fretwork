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
  /**
   * Sync correction in milliseconds — POSITIVE moves the lyrics LATER. Absent = 0.
   *
   * An LRC's timestamps are anchored to the COMMERCIAL recording, while a chart's audio is a different
   * rip (a different intro, a different master), so injected lyrics run EARLY: the correction is
   * typically a positive nudge of a few THOUSAND ms, and it varies per chart — hence a per-chart
   * control rather than one global constant.
   */
  offsetMs?: number;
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

/** What became of one chart's removal. */
export type LyricsRemoveStatus =
  /** Every notes file that carried our lyrics is clean again. */
  | "removed"
  /** At least one notes file was cleaned, at least one failed. */
  | "partial"
  /**
   * REFUSED: the chart's `PART VOCALS` is a real, charted MELODY — the charter's own vocals part, not
   * the flat synthetic track we generate. Nothing in the folder was touched.
   */
  | "not-ours"
  /** Nothing of ours to remove (the chart never carried our lyrics). */
  | "no-lyrics"
  /** The folder holds neither a `.chart` nor a `.mid`. */
  | "no-chart-file"
  /** The folder (or every notes file in it) could not be read/written. */
  | "failed";

/** The outcome for ONE chart. One result per path, in request order. */
export interface LyricsRemoveResult {
  /** Echoes the requested folder path, so a caller can match results back to charts. */
  path: string;
  /** True when the chart's notes file(s) no longer carry our lyrics (`removed` or `partial`). */
  removed: boolean;
  /** Why it worked / why it didn't — the reason to show when `removed` is false. */
  status: LyricsRemoveStatus;
  /** The first failure's message (`partial` / `failed`), for the UI + logs. Absent when nothing failed. */
  message?: string;
}

export interface LyricsInjector {
  /** Inject the given LRC into each chart folder. Resolves to one {@link LyricsInjectResult} per request,
   *  in request order; never rejects for a per-chart failure. */
  inject(requests: LyricsInjectRequest[]): Promise<LyricsInjectResult[]>;
  /**
   * Undo an injection: strip the lyrics WE wrote from each chart folder, leaving the rest of the notes
   * file byte-identical — the escape hatch for lyrics that landed out of sync, and the first half of a
   * re-inject with a corrected {@link LyricsInjectRequest.offsetMs}.
   *
   * A charter's OWN vocals chart is never removed: such a folder comes back `not-ours`, untouched.
   * Resolves to one {@link LyricsRemoveResult} per path, in request order; never rejects for a per-chart
   * failure.
   */
  remove(paths: string[]): Promise<LyricsRemoveResult[]>;
}
