import { contextBridge, ipcRenderer } from "electron";

// The typed capability bridge exposed on `window.fretwork`. contextIsolation means the renderer only
// ever sees what we place here. Settings live in the renderer's localStorage; only native operations
// (the folder picker; later scan/download) cross to main via `ipcRenderer.invoke`.
const api = {
  fs: {
    pickFolder: (): Promise<string | null> => ipcRenderer.invoke("fs:pickFolder"),
  },
};

export type FretworkBridge = typeof api;

contextBridge.exposeInMainWorld("fretwork", api);
