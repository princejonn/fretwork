import { useMemo } from "react";
import { useSettings } from "./use-settings";

/**
 * The facets to pre-fill on a fresh search visit, from local settings: the required instrument keys +
 * the user's preferred difficulty tier (their "these matter to me" markers). Nothing set → empty →
 * search opens clean/pure. This is a soft default only; the facets remain fully editable.
 */
export const useSearchPreseed = (): { instruments: string[]; difficulties: string[] } => {
  const { settings } = useSettings();
  const instruments = settings.instruments.filter((i) => i.required).map((i) => i.key);
  const difficulties = settings.preferredDifficulty ? [settings.preferredDifficulty] : [];
  return useMemo(
    () => ({ instruments, difficulties }),
    [instruments.join(","), difficulties.join(",")],
  );
};
