import type {
  DownloadRequest,
  DownloadResult,
  FileSystemService,
  LibraryScanner,
} from "@fretwork/platform";

// The preload (contextBridge) exposes the native capability bridge on `window.fretwork` — the folder
// picker (`fs`), the library scan (`library`), and the chart download (`download`), each forwarding to
// main over IPC. `download.chart` is the RAW bridge (rejects with a coded plain Error); the renderer's
// desktopDownloadService adapts it to a DownloadService (mapping to DownloadError).
declare global {
  interface Window {
    fretwork: {
      fs: FileSystemService;
      library: LibraryScanner;
      download: { chart: (request: DownloadRequest) => Promise<DownloadResult> };
    };
  }
}

/** The renderer-side {@link FileSystemService} — forwards to the preload IPC bridge (accessed lazily at
 *  call time, so importing this module never touches `window` at eval time). */
export const desktopFileSystem: FileSystemService = {
  pickFolder: () => window.fretwork.fs.pickFolder(),
};
