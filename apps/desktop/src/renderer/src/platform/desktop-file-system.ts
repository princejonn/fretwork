import type { FileSystemService, LibraryScanner } from "@fretwork/platform";

// The preload (contextBridge) exposes the native capability bridge on `window.fretwork` — the folder
// picker (`fs`) and the library scan (`library`), each forwarding to main over IPC.
declare global {
  interface Window {
    fretwork: { fs: FileSystemService; library: LibraryScanner };
  }
}

/** The renderer-side {@link FileSystemService} — forwards to the preload IPC bridge (accessed lazily at
 *  call time, so importing this module never touches `window` at eval time). */
export const desktopFileSystem: FileSystemService = {
  pickFolder: () => window.fretwork.fs.pickFolder(),
};
