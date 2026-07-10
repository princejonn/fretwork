import { anonymousAuthService, localSettingsStore } from "@fretwork/app";
import type { Platform } from "@fretwork/platform";

/**
 * The web host's {@link Platform}: the required capabilities only — local settings (localStorage) and
 * anonymous auth, both shared from @fretwork/app. The optional feature-gates are deliberately omitted:
 * `downloadService` stays unwired (a `browserDownloadService` exists, but web is browse-only today),
 * and `libraryScanner`/`fileSystem` are desktop-only — their absence gates those features off on web.
 */
export const browserPlatform: Platform = {
  settingsStore: localSettingsStore,
  authService: anonymousAuthService,
};
