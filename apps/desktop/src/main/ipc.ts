import type { LyricsInjectRequest } from "@fretwork/platform";
import { app, dialog, ipcMain } from "electron";
import { rm } from "node:fs/promises";
import { join } from "node:path";
import { downloadChart, type DownloadChartArgs } from "./downloader";
import { injectLyricsBatch, removeLyricsBatch } from "./lyrics-injector";
import { scanLibrary } from "./scanner";

const scanCachePath = (): string =>
  join(app.getPath("userData"), "library-scan-cache.json");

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

  // Scan the given library folders and return one record per installed chart. Reuses an on-disk cache
  // (userData) for unchanged folders — first scan is slow, re-scans near-instant. Streams throttled
  // progress back to the renderer for a scan progress bar.
  ipcMain.handle("library:scan", async (event, folders: string[]) => {
    await scanLibrary(folders, {
      cachePath: scanCachePath(),
      onProgress: (done, total) => {
        // Throttle: every 25 folders + the final one, so a warm scan doesn't flood IPC.
        if (done % 25 === 0 || done === total)
          event.sender.send("library:scan-progress", { done, total });
      },
      onBatch: (records) => event.sender.send("library:scan-batch", records),
    });
    // Records streamed via scan-batch — nothing to return.
  });

  // Delete the scan cache so the next scan is a full cold read (used by the Settings reset).
  ipcMain.handle("library:clear-cache", () => rm(scanCachePath(), { force: true }));

  // Download one chart's `.sng` into the library folder (single file or extracted folder). Rejects with
  // a coded Error ("already-exists" / "http-<status>") the renderer maps to a DownloadError.
  ipcMain.handle("download:chart", (_event, args: DownloadChartArgs) =>
    downloadChart(args),
  );

  // Inject lyrics into charts already installed in the library (the ones that never went through the
  // downloader). Main is dumb — the renderer supplies the folder path, the LRC text and the sync
  // `offsetMs`, and has already skipped the charts that carry their own lyrics. Never rejects: one
  // result per request, so one bad chart doesn't abort the batch.
  ipcMain.handle("lyrics:inject", (_event, requests: LyricsInjectRequest[]) =>
    injectLyricsBatch(requests),
  );

  // Undo an injection: strip the lyrics WE wrote from each chart folder (the fix for lyrics that landed
  // out of sync — remove, then re-inject with a corrected offset). A charter's own vocals chart is
  // refused (`not-ours`), never deleted. Never rejects: one result per path.
  ipcMain.handle("lyrics:remove", (_event, paths: string[]) => removeLyricsBatch(paths));
};
