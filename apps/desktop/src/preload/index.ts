import type { ScannedLibraryChart } from "@fretwork/platform";
import { contextBridge, ipcRenderer } from "electron";

// The typed capability bridge exposed on `window.fretwork`. contextIsolation means the renderer only
// ever sees what we place here. Settings live in the renderer's localStorage; only native operations
// (the folder picker, the library scan; later download) cross to main via `ipcRenderer.invoke`.
const api = {
  fs: {
    pickFolder: (): Promise<string | null> => ipcRenderer.invoke("fs:pickFolder"),
  },
  library: {
    scan: (folders: string[]): Promise<ScannedLibraryChart[]> =>
      ipcRenderer.invoke("library:scan", folders),
  },
};

export type FretworkBridge = typeof api;

contextBridge.exposeInMainWorld("fretwork", api);
