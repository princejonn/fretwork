/**
 * Native filesystem access for the desktop app. Settings data (library folders, download prefs) lives
 * in the renderer's localStorage like every other setting — only operations that need the OS go through
 * here. Web has no implementation, so its absence gates the desktop-only UI (the Settings page shows the
 * native section iff this capability is present). Phase 5/6 add `has` / scan / download.
 */
export interface FileSystemService {
  /** Open the OS folder picker; resolves to the chosen absolute path, or null if cancelled. */
  pickFolder(): Promise<string | null>;
}
