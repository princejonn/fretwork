import {
  DEFAULT_SETTINGS,
  LYRICS_ENABLED,
  type Settings,
  type SettingsStore,
} from "@fretwork/platform";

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
    const parsed = raw ? (JSON.parse(raw) as Partial<Settings>) : {};
    const merged = { ...DEFAULT_SETTINGS, ...parsed };
    // Older stored instruments predate per-instrument difficulty tiers (and the short-lived flat
    // `difficulties` list) — coerce each to carry a `difficulties` array. Any legacy top-level
    // `difficulties`/`preferredDifficulty` is simply dropped (pre-alpha, not worth migrating onto a
    // specific instrument). Guard the shape so a malformed `instruments` (e.g. hand-tampered `null`)
    // resets only that field, not the whole settings blob.
    merged.instruments = Array.isArray(merged.instruments)
      ? merged.instruments.map((i) => ({
          ...i,
          difficulties: Array.isArray(i.difficulties) ? i.difficulties : [],
        }))
      : [];
    // Lyrics injection is PARKED (see LYRICS_ENABLED): the words land seconds early and there's no
    // automatic fix yet. Pin the setting off rather than merely hiding its toggle — a user who turned it
    // ON before the park has `true` persisted, and would otherwise keep silently injecting misaligned
    // lyrics into every download with no UI left to stop it.
    if (!LYRICS_ENABLED) merged.downloadLyrics = false;
    cached = merged;
  } catch {
    cached = DEFAULT_SETTINGS;
  }
  return cached;
};

/** The shared renderer {@link SettingsStore} — localStorage-backed, so any renderer with
 *  `localStorage` (the web browser AND the Electron renderer) reuses it. A single JSON blob under one
 *  key; every `set` notifies subscribers so `useSettings` (useSyncExternalStore) re-renders. */
export const localSettingsStore: SettingsStore = {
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
