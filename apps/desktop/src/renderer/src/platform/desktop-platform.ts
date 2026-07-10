import { anonymousAuthService, localSettingsStore } from "@fretwork/app";
import type { Platform } from "@fretwork/platform";

/**
 * The desktop host's {@link Platform}. This phase: the shared renderer capabilities only — settings
 * via the Electron renderer's localStorage + anonymous auth (identical to web). The desktop-only
 * feature-gates (downloadService over IPC, libraryScanner, fileSystem) light up in later phases; their
 * absence keeps those features off for now, exactly as on web.
 */
export const desktopPlatform: Platform = {
  settingsStore: localSettingsStore,
  authService: anonymousAuthService,
};
