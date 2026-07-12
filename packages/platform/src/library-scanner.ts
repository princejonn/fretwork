/**
 * Scans the local Clone Hero library so the UI can show have/don't-have per chart + per song.
 * Desktop-only (reads the songs folders); web has no implementation, so its absence gates the
 * "installed" badges off. Returns one record per installed chart — enough for the client's inline
 * match (contentKey/md5 set membership) AND the `POST /v1/library/resolve` manifest (contentKey +
 * name/artist trigram fallback for the ~1% whose content differs from the catalog's copy).
 */
export interface ScannedLibraryChart {
  /** `@fretwork/core` `chartFingerprint`; null when the chart didn't parse (no notesData). */
  contentKey: string | null;
  /** scan-chart md5 (the byte-identical fast path, client-side only). */
  md5: string;
  /** song.ini title/artist — the trigram-fallback keys for the resolve endpoint + Library table. */
  name: string;
  artist: string;
  /** Charter credit + charted instruments + audio length — display columns for the desktop Library page. */
  charter: string;
  instruments: string[];
  lengthSec: number | null;
}

export interface LibraryScanner {
  /** Scan the given library (songs) folders and return one record per installed chart. */
  scan(folders: string[]): Promise<ScannedLibraryChart[]>;
}
