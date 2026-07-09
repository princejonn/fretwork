/** A user instrument preference — ordered (priority) with a "required" flag. */
export interface InstrumentPref {
  /** Instrument key (matches `/config` instrument keys). */
  key: string;
  /** When true, a song must be charted for this instrument to appear (an AND requirement). */
  required: boolean;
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

/** The user's local preferences. Device-local (localStorage) in v1; synced per-user in phase 2. */
export interface Settings {
  /** Ordered instrument preferences (priority order + per-instrument "required"). */
  instruments: InstrumentPref[];
  /** Ordered author priority — used to pick the best chart when downloading. */
  authorPriority: AuthorPref[];
  /** The single difficulty tier (config key easy/medium/hard/expert) the user prefers to play, or
   *  null for no preference. A SOFT signal in the chart pick — a chart that charts this tier on every
   *  required instrument ranks higher — not a hard filter (you still get a chart if none match). Only
   *  weighs alongside a required instrument (nothing to apply it to otherwise). */
  preferredDifficulty: string | null;
}

export const DEFAULT_SETTINGS: Settings = {
  instruments: [],
  authorPriority: [],
  preferredDifficulty: null,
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
