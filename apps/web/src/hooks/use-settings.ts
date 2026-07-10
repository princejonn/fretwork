import type { Settings } from "@fretwork/platform";
import { useCallback, useSyncExternalStore } from "react";
import { usePlatform } from "../platform/platform-context";

/**
 * Reactive access to the user's local {@link Settings}. Reads via `useSyncExternalStore` (so any
 * `set` re-renders every consumer), and `update` patches a subset. The store comes from the injected
 * Platform (browser localStorage on web, the same on desktop) — swap it by injecting a test Platform.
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
  return { settings, update };
};
