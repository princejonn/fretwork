import type { Platform } from "@fretwork/platform";
import { browserAuthService } from "./browser-auth-service";
import { browserSettingsStore } from "./browser-settings-store";

/**
 * The web host's {@link Platform}: the required capabilities only — local settings (localStorage) and
 * anonymous auth. The optional feature-gates are deliberately omitted: `downloadService` stays unwired
 * (a `browserDownloadService` exists, but web is browse-only today), and `libraryScanner`/`fileSystem`
 * are desktop-only — their absence is what gates those features off on web.
 */
export const browserPlatform: Platform = {
  settingsStore: browserSettingsStore,
  authService: browserAuthService,
};
