import type { AuthService } from "./auth-service";
import type { DownloadService } from "./download-service";
import type { FileSystemService } from "./file-system-service";
import type { LibraryScanner } from "./library-scanner";
import type { LyricsInjector } from "./lyrics-injector";
import type { SettingsStore } from "./settings-store";

/**
 * The host capabilities a Fretwork app injects at its root. Required everywhere: local settings +
 * auth (anonymous in v1). The optional ones are the FEATURE GATES — a capability's presence is what
 * lights up its UI (the download button iff `downloadService`, have/don't-have badges iff
 * `libraryScanner`/`fileSystem`). So web (browse-only) omits them and desktop supplies them; there is
 * no `isDesktop` boolean. Inject a partial Platform in tests to drive those gates directly.
 */
export interface Platform {
  /** Local user settings (pick/browse prefs). Web + desktop both use the browser localStorage store. */
  settingsStore: SettingsStore;
  /** Access-token access for the api client; v1 returns null (anonymous). */
  authService: AuthService;
  /** Chart download. Present ⇒ the download UI is enabled (desktop v1; web stays browse-only for now). */
  downloadService?: DownloadService;
  /** Local Clone Hero library scan (installed chart hashes). Desktop-only. */
  libraryScanner?: LibraryScanner;
  /** Native filesystem operations (folder picker; later has/scan/download). Desktop-only — its presence
   *  gates the Settings page's native section (library folders + download prefs). */
  fileSystem?: FileSystemService;
  /** Lyrics injection into charts already installed in the local library (the ones that never went
   *  through our downloader). Desktop-only — its presence gates that UI. */
  lyricsInjector?: LyricsInjector;
}
