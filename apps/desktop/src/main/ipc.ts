import { dialog, ipcMain } from "electron";

/**
 * Register every main-process IPC handler. Called once on app ready, before the window loads. Main is
 * stateless — settings live in the renderer's localStorage; only native operations (the folder picker;
 * later scan/download) come through here.
 */
export const registerIpc = (): void => {
  ipcMain.handle("fs:pickFolder", async (): Promise<string | null> => {
    const result = await dialog.showOpenDialog({
      properties: ["openDirectory", "createDirectory"],
    });
    return result.canceled || result.filePaths.length === 0 ? null : result.filePaths[0];
  });
};
