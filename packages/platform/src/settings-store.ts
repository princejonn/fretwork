/** A user instrument preference — ordered (priority) with a "required" flag. */
export interface InstrumentPref {
  /** Instrument key (matches `/config` instrument keys). */
  key: string;
  /** When true, a song must be charted for this instrument to appear (an AND requirement). */
  required: boolean;
}

/** A user difficulty preference — ordered (priority) with a "required" flag, mirroring
 *  {@link InstrumentPref}. */
export interface DifficultyPref {
  /** Difficulty key (matches `/config` difficulty keys: easy/medium/hard/expert). */
  key: string;
  /** When true, a chart must offer this tier to appear — AND across required tiers, exactly like
   *  required instruments (the chart must have every required tier). The "either tier is fine" case is
   *  expressed by the ordered preference list, not by marking both required. */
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
  /** Ordered difficulty preferences (priority order + per-tier "required"), mirroring instruments.
   *  REQUIRED tiers are a hard filter in the pick (AND — the chart must offer EVERY required tier on the
   *  required instruments); the ordered PREFERRED tiers weigh the ranking (higher-priority tier covered
   *  = better). Empty = no preference. */
  difficulties: DifficultyPref[];
}

export const DEFAULT_SETTINGS: Settings = {
  instruments: [],
  authorPriority: [],
  difficulties: [],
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
