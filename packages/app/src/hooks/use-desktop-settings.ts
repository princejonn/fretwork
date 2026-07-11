import type { LibraryFolder } from "@fretwork/platform";
import { useCallback } from "react";
import { usePlatform } from "../platform/platform-context";
import { useSettings } from "./use-settings";

// Keep exactly one default library folder: if any exist and none (or several) are marked default, pin
// the first candidate. An empty list has no default (nothing to download into yet).
const withOneDefault = (folders: LibraryFolder[]): LibraryFolder[] => {
  if (folders.length === 0) return folders;
  const found = folders.findIndex((f) => f.isDefault);
  const idx = found === -1 ? 0 : found;
  return folders.map((f, i) => ({ ...f, isDefault: i === idx }));
};

/**
 * Desktop native settings. The DATA (library folders + download prefs) lives in the shared localStorage
 * Settings via {@link useSettings} — exactly like web — so no IPC/native store. The only native op is
 * the folder picker (`platform.fileSystem`, desktop-only); `available` is false on web, so the Settings
 * page hides the native section. The library-folder mutations normalise the "exactly one default"
 * invariant here in the renderer (main is stateless).
 */
export const useDesktopSettings = () => {
  const { fileSystem } = usePlatform();
  const { settings, update } = useSettings();

  const setFolders = useCallback(
    (folders: LibraryFolder[]) => update({ libraryFolders: withOneDefault(folders) }),
    [update],
  );

  const addFolder = useCallback(async () => {
    if (!fileSystem) return;
    const path = await fileSystem.pickFolder();
    if (!path || settings.libraryFolders.some((f) => f.path === path)) return; // cancelled / dupe
    setFolders([...settings.libraryFolders, { path, isDefault: false }]);
  }, [fileSystem, settings.libraryFolders, setFolders]);

  const removeFolder = useCallback(
    (path: string) => setFolders(settings.libraryFolders.filter((f) => f.path !== path)),
    [settings.libraryFolders, setFolders],
  );

  const setDefaultFolder = useCallback(
    (path: string) =>
      setFolders(
        settings.libraryFolders.map((f) => ({ ...f, isDefault: f.path === path })),
      ),
    [settings.libraryFolders, setFolders],
  );

  return { available: Boolean(fileSystem), addFolder, removeFolder, setDefaultFolder };
};
