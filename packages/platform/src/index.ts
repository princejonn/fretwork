// @fretwork/platform — capability interfaces the apps implement and inject at their root,
// keeping @fretwork/ui and @fretwork/api-client free of any web/electron API. v1 needs only
// DownloadService (public); the rest light up on desktop + phase-2 auth.
export {
  DownloadError,
  type DownloadService,
  type DownloadRequest,
  type DownloadResult,
  type DownloadErrorReason,
} from "./download-service";
export type { FileSystemService } from "./file-system-service";
export type { AuthService } from "./auth-service";
export type {
  LibraryScanner,
  ScannedLibraryChart,
  ScanProgress,
} from "./library-scanner";
export type {
  LyricsInjector,
  LyricsInjectRequest,
  LyricsInjectResult,
  LyricsInjectStatus,
  LyricsRemoveResult,
  LyricsRemoveStatus,
} from "./lyrics-injector";
export type { Platform } from "./platform";
export {
  DEFAULT_SETTINGS,
  type Settings,
  type SettingsStore,
  type InstrumentPref,
  type AuthorPref,
  type DifficultyPref,
  type LibraryFolder,
} from "./settings-store";
export { LYRICS_ENABLED } from "./feature-flags";
export {
  pickBestChart,
  satisfiesRequired,
  satisfiesRequiredInstruments,
  satisfiesPreferredInstruments,
  scannedToChartLike,
  chartScore,
  type ChartLike,
} from "./pick-best-chart";
export {
  pickPreviewInstrument,
  type PreviewInstrumentOption,
} from "./pick-preview-instrument";
