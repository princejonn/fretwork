/**
 * Scans the local Clone Hero library so the UI can show have/don't-have per chart. Desktop-only
 * (reads the songs folder); web has no implementation. Returns the set of chart hashes present.
 */
export interface LibraryScanner {
  /** Scan the songs folder and return the chart hashes already installed. */
  scan(): Promise<ReadonlySet<string>>;
}
