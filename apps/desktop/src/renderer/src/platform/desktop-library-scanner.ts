import type { LibraryScanner } from "@fretwork/platform";

/** The renderer-side {@link LibraryScanner} — forwards to the preload IPC bridge (`window.fretwork.library`,
 *  accessed lazily at call time so importing this module never touches `window` at eval time). The heavy
 *  file hashing runs in the main process. */
export const desktopLibraryScanner: LibraryScanner = {
  scan: (folders) => window.fretwork.library.scan(folders),
};
