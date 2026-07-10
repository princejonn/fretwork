import { DEFAULT_SETTINGS, type Settings, type SettingsStore } from "@fretwork/platform";

/** Pre-list settings shape, kept only to migrate the old single `preferredDifficulty` on read. */
type LegacySettings = { preferredDifficulty?: string | null };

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
    const parsed = raw ? (JSON.parse(raw) as Partial<Settings> & LegacySettings) : {};
    const merged = { ...DEFAULT_SETTINGS, ...parsed };
    // Migrate the pre-list single `preferredDifficulty` → the ordered `difficulties` list (once).
    if (
      merged.difficulties.length === 0 &&
      typeof parsed.preferredDifficulty === "string" &&
      parsed.preferredDifficulty
    )
      merged.difficulties = [{ key: parsed.preferredDifficulty, required: false }];
    cached = merged;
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
