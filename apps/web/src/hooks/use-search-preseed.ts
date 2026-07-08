import { useMemo } from "react";
import { useSettings } from "./use-settings";

/**
 * The facets to pre-fill on a fresh search visit, from local settings: the required instrument keys +
 * required difficulty tiers (the user's "these matter to me" markers — the same `required` signal that
 * drives opinionated browse). Nothing marked required → empty → search opens clean/pure. This is a
 * soft default only; the facets remain fully editable.
 */
export const useSearchPreseed = (): { instruments: string[]; difficulties: string[] } => {
  const { settings } = useSettings();
  const instruments = settings.instruments.filter((i) => i.required).map((i) => i.key);
  const difficulties = settings.requiredDifficulties;
  return useMemo(
    () => ({ instruments, difficulties }),
    [instruments.join(","), difficulties.join(",")],
  );
};
