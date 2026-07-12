/**
 * Scans the local Clone Hero library so the UI can show have/don't-have per chart + per song.
 * Desktop-only (reads the songs folders); web has no implementation, so its absence gates the
 * "installed" badges off. Returns the two match sets the client tests a catalog chart against.
 */
export interface InstalledLibrary {
  /** Rename-proof content fingerprints (`@fretwork/core` `chartFingerprint`) — the ~99% match, survives
   *  Bridge's song.ini renames. */
  contentKeys: string[];
  /** Exact scan-chart md5s (the enchor download identity) — the byte-identical fast path. */
  md5s: string[];
}

export interface LibraryScanner {
  /** Scan the given library (songs) folders and return the installed chart keys. */
  scan(folders: string[]): Promise<InstalledLibrary>;
}
