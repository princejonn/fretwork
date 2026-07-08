import type { Settings, SettingsStore } from "@fretwork/platform";
import { useCallback, useSyncExternalStore } from "react";
import { browserSettingsStore } from "../platform/browser-settings-store";

/**
 * Reactive access to the user's local {@link Settings}. Reads via `useSyncExternalStore` (so any
 * `set` re-renders every consumer), and `update` patches a subset. The store is injected (defaults
 * to the browser localStorage one) so tests + a future desktop app can swap it.
 */
export const useSettings = (store: SettingsStore = browserSettingsStore) => {
  const settings = useSyncExternalStore(store.subscribe, store.get, store.get);
  const update = useCallback(
    (patch: Partial<Settings>) => store.set({ ...store.get(), ...patch }),
    [store],
  );
  return { settings, update };
};
