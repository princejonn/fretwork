/** A user difficulty preference — ordered (priority) with a "required" flag. Lives under an instrument
 *  ({@link InstrumentPref.difficulties}), since difficulty is per-instrument (a chart's guitar and drums
 *  chart different tiers). */
export interface DifficultyPref {
  /** Difficulty key (matches `/config` difficulty keys: easy/medium/hard/expert). */
  key: string;
  /** When true, the chart's copy of the parent instrument must offer this tier — AND across the
   *  instrument's required tiers. Only gates candidacy when the parent instrument is itself required (a
   *  hard filter on an instrument you don't require is meaningless). The "either tier is fine" case is
   *  the ordered preference list, not two required tiers. */
  required: boolean;
}

/** A user instrument preference — ordered (priority), a "required" flag, and its OWN ordered difficulty
 *  preferences. Difficulty is a child of the instrument, not a global list. */
export interface InstrumentPref {
  /** Instrument key (matches `/config` instrument keys). */
  key: string;
  /** When true, a song must be charted for this instrument to appear (an AND requirement). */
  required: boolean;
  /** Ordered per-instrument difficulty preferences (priority order + per-tier "required"). Empty = any
   *  tier is fine. */
  difficulties: DifficultyPref[];
}

/** A prioritised chart author, in the user's preferred download order. */
export interface AuthorPref {
  id: string;
  name: string;
  /** Whether this is an official studio (Neversoft/Harmonix/…). Lets the chart pick give a credited
   *  official author some weight even when they're not the chart's primary author. */
  official?: boolean;
  /** When true, this author is a REQUIRED signal (ANY across required authors): a chart whose primary
   *  author is a required author wins strongly in the pick (a strong signal, not a hard filter there),
   *  and browse only shows songs that have such a chart (a hard filter there). */
  required?: boolean;
}

/** A Clone Hero library (songs) folder. Exactly one folder is the default download target. */
export interface LibraryFolder {
  /** Absolute path to the library (songs) folder. */
  path: string;
  /** Whether downloads land here. Exactly one folder in the list is the default. */
  isDefault: boolean;
}

/** The user's local preferences. Device-local (localStorage) in v1; synced per-user in phase 2.
 *  Web + desktop share one store; the `desktop*` fields below are only surfaced/edited on desktop
 *  (the Settings page gates that section on the native capability), harmless defaults on web. */
export interface Settings {
  /** Ordered instrument preferences (priority order + per-instrument "required"). */
  instruments: InstrumentPref[];
  /** Ordered author priority — used to pick the best chart when downloading. */
  authorPriority: AuthorPref[];
  /** When true, browse lists ignore the required filter and show everything (song detail still hides
   *  charts that don't match your settings). A global browsing toggle; default off. */
  showAllInBrowse: boolean;
  // ── Desktop-only (unused on web) ──────────────────────────────────────────────────────────────
  /** Clone Hero library folders to scan; one is the default download target. Empty until the user adds one. */
  libraryFolders: LibraryFolder[];
  /** Download the (large) background video when a chart has one. */
  downloadVideos: boolean;
  /** Inject synced lyrics (LRCLIB, via the proxy) into a chart that has none, at download time.
   *  ⚠ **Defaults OFF, and should stay off until you've tuned {@link lyricsOffsetMs}.** LRC timestamps are
   *  anchored to the COMMERCIAL recording; a chart's audio is a different rip, so the words land
   *  2–6s early (measured, varying per chart). Injecting is only useful once an offset is dialled in. */
  downloadLyrics: boolean;
  /** Milliseconds to shift injected lyrics by. **Positive = later.** The global default; a chart can
   *  override it via {@link lyricsOffsets}.
   *
   *  This exists because LRC timing CANNOT be aligned automatically: the LRC is timed to the commercial
   *  release, the chart's audio is a game rip, and the gap is 2–6s and differs per chart. The only signal
   *  that could measure it is a vocals stem, and the charts that need lyrics are precisely the ones
   *  without one (Guitar Hero rips) — so, like Bridge, we let the user nudge it by ear. */
  lyricsOffsetMs: number;
  /** Per-chart lyric offsets in ms, keyed by the chart's `contentKey` (stable across renames and across
   *  the injection itself — injecting changes the md5 but not the contentKey). Overrides
   *  {@link lyricsOffsetMs}. */
  lyricsOffsets: Record<string, number>;
  /** Folder naming template for downloads, e.g. `{artist} - {name} ({charter})`. */
  chartFolderName: string;
}

export const DEFAULT_SETTINGS: Settings = {
  instruments: [],
  authorPriority: [],
  showAllInBrowse: false,
  libraryFolders: [],
  downloadVideos: true,
  downloadLyrics: false,
  lyricsOffsetMs: 0,
  lyricsOffsets: {},
  chartFolderName: "{artist} - {name} ({charter})",
};

/**
 * Persists the user's {@link Settings}. Web = localStorage; desktop = a native store; phase 2 syncs
 * per-user. Synchronous get/set + a `subscribe` so reactive UIs (useSyncExternalStore) stay in sync.
 */
export interface SettingsStore {
  get(): Settings;
  set(settings: Settings): void;
  /** Register a change listener; returns an unsubscribe. */
  subscribe(listener: () => void): () => void;
}
