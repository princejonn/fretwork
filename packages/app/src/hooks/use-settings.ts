import { DEFAULT_SETTINGS, type Settings } from "@fretwork/platform";
import { useCallback, useSyncExternalStore } from "react";
import { usePlatform } from "../platform/platform-context";

/**
 * Reactive access to the user's local {@link Settings}. Reads via `useSyncExternalStore` (so any
 * `set` re-renders every consumer), `update` patches a subset, and `reset` restores the defaults (used
 * by the Settings reset). The store comes from the injected Platform (browser localStorage on web, the
 * same on desktop) — swap it by injecting a test Platform.
 */
export const useSettings = () => {
  const { settingsStore } = usePlatform();
  const settings = useSyncExternalStore(
    settingsStore.subscribe,
    settingsStore.get,
    settingsStore.get,
  );
  const update = useCallback(
    (patch: Partial<Settings>) => settingsStore.set({ ...settingsStore.get(), ...patch }),
    [settingsStore],
  );
  const reset = useCallback(() => settingsStore.set(DEFAULT_SETTINGS), [settingsStore]);
  return { settings, update, reset };
};
