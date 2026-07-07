import { DEFAULT_SETTINGS, type Settings, type SettingsStore } from "@fretwork/platform";

const KEY = "fretwork.settings";
const listeners = new Set<() => void>();

// Cache the parsed value keyed by the raw string, so `get()` returns a STABLE reference while the
// stored value is unchanged. Required by useSyncExternalStore — a fresh object each call loops.
let cachedRaw: string | null = null;
let cached: Settings = DEFAULT_SETTINGS;

const read = (): Settings => {
  const raw = localStorage.getItem(KEY);
  if (raw === cachedRaw) return cached;
  cachedRaw = raw;
  try {
    // Merge over defaults so a newly-added setting is never `undefined`.
    cached = raw
      ? { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<Settings>) }
      : DEFAULT_SETTINGS;
  } catch {
    cached = DEFAULT_SETTINGS;
  }
  return cached;
};

/** The web {@link SettingsStore} — localStorage-backed. A single JSON blob under one key; every
 *  `set` notifies subscribers so `useSettings` (useSyncExternalStore) re-renders. */
export const browserSettingsStore: SettingsStore = {
  get: read,
  set(settings) {
    localStorage.setItem(KEY, JSON.stringify(settings));
    for (const listener of listeners) listener();
  },
  subscribe(listener) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
