import type {
  DownloadRequest,
  DownloadResult,
  LyricsInjectRequest,
  LyricsInjectResult,
  LyricsRemoveResult,
  ScannedLibraryChart,
  ScanProgress,
} from "@fretwork/platform";
import { contextBridge, ipcRenderer } from "electron";

// The typed capability bridge exposed on `window.fretwork`. contextIsolation means the renderer only
// ever sees what we place here. Settings live in the renderer's localStorage; only native operations
// (the folder picker, the library scan, the chart download, lyrics injection into installed charts)
// cross to main via `ipcRenderer.invoke`.
const api = {
  fs: {
    pickFolder: (): Promise<string | null> => ipcRenderer.invoke("fs:pickFolder"),
  },
  library: {
    scan: (folders: string[]): Promise<void> =>
      ipcRenderer.invoke("library:scan", folders),
    onScanBatch: (listener: (records: ScannedLibraryChart[]) => void): (() => void) => {
      const handler = (_e: unknown, records: ScannedLibraryChart[]): void =>
        listener(records);
      ipcRenderer.on("library:scan-batch", handler);
      return () => ipcRenderer.removeListener("library:scan-batch", handler);
    },
    onScanProgress: (listener: (progress: ScanProgress) => void): (() => void) => {
      const handler = (_e: unknown, progress: ScanProgress): void => listener(progress);
      ipcRenderer.on("library:scan-progress", handler);
      return () => ipcRenderer.removeListener("library:scan-progress", handler);
    },
    clearCache: (): Promise<void> => ipcRenderer.invoke("library:clear-cache"),
  },
  download: {
    chart: (request: DownloadRequest): Promise<DownloadResult> =>
      ipcRenderer.invoke("download:chart", request),
  },
  lyrics: {
    inject: (requests: LyricsInjectRequest[]): Promise<LyricsInjectResult[]> =>
      ipcRenderer.invoke("lyrics:inject", requests),
    remove: (paths: string[]): Promise<LyricsRemoveResult[]> =>
      ipcRenderer.invoke("lyrics:remove", paths),
  },
};

export type FretworkBridge = typeof api;

contextBridge.exposeInMainWorld("fretwork", api);
