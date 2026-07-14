import { anonymousAuthService, localSettingsStore } from "@fretwork/app";
import type { Platform } from "@fretwork/platform";
import { desktopDownloadService } from "./desktop-download-service";
import { desktopFileSystem } from "./desktop-file-system";
import { desktopLibraryScanner } from "./desktop-library-scanner";
import { desktopLyricsInjector } from "./desktop-lyrics-injector";

/**
 * The desktop host's {@link Platform}. Settings (incl. the desktop-only library folders + download
 * prefs) live in the renderer's localStorage via the shared `localSettingsStore`, exactly like web —
 * only native operations go through `fileSystem` (the folder picker), `libraryScanner` (the local
 * library scan) and `lyricsInjector` (lyrics into already-installed charts), all over IPC. The presence
 * of `fileSystem` gates the Settings page's native section; `libraryScanner` gates the "installed"
 * badges; `lyricsInjector` gates the "add lyrics to my library" UI.
 */
export const desktopPlatform: Platform = {
  settingsStore: localSettingsStore,
  authService: anonymousAuthService,
  fileSystem: desktopFileSystem,
  libraryScanner: desktopLibraryScanner,
  downloadService: desktopDownloadService,
  lyricsInjector: desktopLyricsInjector,
};
