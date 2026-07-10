import { contextBridge } from "electron";

// Phase 0: no capabilities exposed yet. contextIsolation means the renderer only ever sees what we
// explicitly place on `window.fretwork` here — the typed IPC bridge (fs / library / download
// channels) lands in Phase 3. The empty object reserves the namespace + proves the bridge wires up.
contextBridge.exposeInMainWorld("fretwork", {});
