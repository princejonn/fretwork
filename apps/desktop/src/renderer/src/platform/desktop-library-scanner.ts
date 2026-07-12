import type { LibraryScanner } from "@fretwork/platform";

/** The renderer-side {@link LibraryScanner} — forwards to the preload IPC bridge (`window.fretwork.library`,
 *  accessed lazily at call time so importing this module never touches `window` at eval time). The heavy
 *  file hashing + caching run in the main process; progress streams back over IPC. */
export const desktopLibraryScanner: LibraryScanner = {
  scan: (folders) => window.fretwork.library.scan(folders),
  onScanBatch: (listener) => window.fretwork.library.onScanBatch(listener),
  onScanProgress: (listener) => window.fretwork.library.onScanProgress(listener),
  clearCache: () => window.fretwork.library.clearCache(),
};
