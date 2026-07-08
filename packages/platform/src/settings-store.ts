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
  /** Difficulty tiers (config keys: easy/medium/hard/expert) that must be charted **on every
   *  required instrument** for a chart to qualify — a hard filter in the chart pick. Only bites
   *  alongside a required instrument (nothing to apply them to otherwise). */
  requiredDifficulties: string[];
}

export const DEFAULT_SETTINGS: Settings = {
  instruments: [],
  authorPriority: [],
  requiredDifficulties: [],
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
