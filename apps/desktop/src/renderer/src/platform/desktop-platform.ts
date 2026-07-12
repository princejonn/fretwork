import { anonymousAuthService, localSettingsStore } from "@fretwork/app";
import type { Platform } from "@fretwork/platform";
import { desktopDownloadService } from "./desktop-download-service";
import { desktopFileSystem } from "./desktop-file-system";
import { desktopLibraryScanner } from "./desktop-library-scanner";

/**
 * The desktop host's {@link Platform}. Settings (incl. the desktop-only library folders + download
 * prefs) live in the renderer's localStorage via the shared `localSettingsStore`, exactly like web —
 * only native operations go through `fileSystem` (the folder picker) + `libraryScanner` (the local
 * library scan), both over IPC. The presence of `fileSystem` gates the Settings page's native section;
 * `libraryScanner` gates the "installed" badges.
 */
export const desktopPlatform: Platform = {
  settingsStore: localSettingsStore,
  authService: anonymousAuthService,
  fileSystem: desktopFileSystem,
  libraryScanner: desktopLibraryScanner,
  downloadService: desktopDownloadService,
};
