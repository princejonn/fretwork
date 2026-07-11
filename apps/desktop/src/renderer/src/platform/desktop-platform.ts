import { anonymousAuthService, localSettingsStore } from "@fretwork/app";
import type { Platform } from "@fretwork/platform";
import { desktopFileSystem } from "./desktop-file-system";

/**
 * The desktop host's {@link Platform}. Settings (incl. the desktop-only library folders + download
 * prefs) live in the renderer's localStorage via the shared `localSettingsStore`, exactly like web —
 * only native operations go through `fileSystem` (the folder picker over IPC; later scan/download).
 * The presence of `fileSystem` gates the Settings page's native section on.
 */
export const desktopPlatform: Platform = {
  settingsStore: localSettingsStore,
  authService: anonymousAuthService,
  fileSystem: desktopFileSystem,
};
