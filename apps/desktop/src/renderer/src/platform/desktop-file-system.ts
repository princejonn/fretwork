import type { FileSystemService } from "@fretwork/platform";

// The preload (contextBridge) exposes native ops on `window.fretwork.fs`; its shape IS a
// FileSystemService (pickFolder over IPC; later has/scan/download).
declare global {
  interface Window {
    fretwork: { fs: FileSystemService };
  }
}

/** The renderer-side {@link FileSystemService} — forwards to the preload IPC bridge (accessed lazily at
 *  call time, so importing this module never touches `window` at eval time). */
export const desktopFileSystem: FileSystemService = {
  pickFolder: () => window.fretwork.fs.pickFolder(),
};
