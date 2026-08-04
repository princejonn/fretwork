/**
 * Scans the local Clone Hero library so the UI can show have/don't-have per chart + per song.
 * Desktop-only (reads the songs folders); web has no implementation, so its absence gates the
 * "installed" badges off. Returns one record per installed chart — enough for the client's inline
 * match (contentKey/md5 set membership) AND the `POST /v1/library/resolve` manifest (contentKey +
 * name/artist trigram fallback for the ~1% whose content differs from the catalog's copy).
 */
export interface ScannedLibraryChart {
  /** Absolute path of the chart FOLDER on disk — the handle for anything that writes back into an
   *  installed chart (e.g. {@link import("./lyrics-injector").LyricsInjector}). */
  path: string;
  /** `@fretwork/core` `chartFingerprint`; null when the chart didn't parse (no notesData). */
  contentKey: string | null;
  /** scan-chart md5 (the byte-identical fast path, client-side only). */
  md5: string;
  /** song.ini title/artist — the trigram-fallback keys for the resolve endpoint + Library table. */
  name: string;
  artist: string;
  /** Charter credit + charted instruments + audio length — display columns for the desktop Library page. */
  charter: string;
  /** Each charted instrument with the difficulty tiers it charts (keys `easy|medium|hard|expert`) —
   *  so a client-side filter can ask "does this installed chart have guitar+medium?" from disk truth. */
  instruments: { instrument: string; difficulties: string[] }[];
  lengthSec: number | null;
  /** The chart already carries lyric events (scan-chart `notesData.hasLyrics`); false when it doesn't
   *  or didn't parse. THE gate for lyrics injection into an installed chart — injecting REPLACES the
   *  notes file's lyric events, so a chart that has its own must never be injected into. */
  hasLyrics: boolean;
}

/** Scan progress — folders processed of the total found. */
export interface ScanProgress {
  done: number;
  total: number;
}

export interface LibraryScanner {
  /** Scan the given library (songs) folders. Records stream back via {@link onScanBatch} (so the UI can
   *  resolve + show them incrementally); the returned promise resolves when the scan is complete. Reuses
   *  an on-disk cache for unchanged folders, so the first scan is slow but re-scans are near-instant. */
  scan(folders: string[]): Promise<void>;
  /** Subscribe to scanned-record batches (~every 25 folders) while a scan runs; returns an unsubscribe. */
  onScanBatch(listener: (records: ScannedLibraryChart[]) => void): () => void;
  /** Subscribe to scan progress (fires while a scan runs); returns an unsubscribe. */
  onScanProgress(listener: (progress: ScanProgress) => void): () => void;
  /** Delete the on-disk scan cache so the next scan is a full (cold) re-read — for a clean reset. */
  clearCache(): Promise<void>;
}
