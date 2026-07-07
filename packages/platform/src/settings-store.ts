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
}

/** The user's local preferences. Device-local (localStorage) in v1; synced per-user in phase 2. */
export interface Settings {
  /** Ordered instrument preferences (priority order + per-instrument "required"). */
  instruments: InstrumentPref[];
  /** Ordered author priority — used to pick the best chart when downloading. */
  authorPriority: AuthorPref[];
}

export const DEFAULT_SETTINGS: Settings = { instruments: [], authorPriority: [] };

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
