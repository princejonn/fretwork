import { dialog, ipcMain } from "electron";
import { scanLibrary } from "./scanner";

/**
 * Register every main-process IPC handler. Called once on app ready, before the window loads. Main is
 * stateless — settings live in the renderer's localStorage; only native operations (the folder picker,
 * the library scan; later download) come through here.
 */
export const registerIpc = (): void => {
  ipcMain.handle("fs:pickFolder", async (): Promise<string | null> => {
    const result = await dialog.showOpenDialog({
      properties: ["openDirectory", "createDirectory"],
    });
    return result.canceled || result.filePaths.length === 0 ? null : result.filePaths[0];
  });

  // Scan the given library folders (heavy — reads every chart file to hash) and return the installed
  // content keys + md5s. The renderer holds them and flags "installed" charts by set membership.
  ipcMain.handle("library:scan", (_event, folders: string[]) => scanLibrary(folders));
};
