import type { RequiredParams } from "@fretwork/api-client";
import { useMemo } from "react";
import { useSettings } from "./use-settings";

/**
 * The user's opinionated-browse filter, derived from local settings: required instrument keys (a chart
 * must cover them ALL) + required author ids (a chart by ANY qualifies) + `<instrument>:<tier>` pairs
 * for the per-instrument required difficulty tiers (each required instrument's required tiers). Empty
 * arrays when nothing is required (or when the global **"Show all"** setting is on), so the browse hooks
 * omit the params and hit the proxy's cached unfiltered path. Search never uses this — it stays pure.
 * The `showAllInBrowse` setting short-circuits browse ONLY — the song-detail chart pick still filters.
 */
export const useRequiredParams = (): RequiredParams => {
  const { settings } = useSettings();
  const showAll = settings.showAllInBrowse;
  const requiredInstruments = showAll
    ? []
    : settings.instruments.filter((i) => i.required).map((i) => i.key);
  const requiredAuthors = showAll
    ? []
    : settings.authorPriority.filter((a) => a.required).map((a) => a.id);
  // Required tiers scoped to their (required) instrument → "guitar:hard" pairs.
  const requiredDifficulties = showAll
    ? []
    : settings.instruments
        .filter((i) => i.required)
        .flatMap((i) =>
          i.difficulties.filter((d) => d.required).map((d) => `${i.key}:${d.key}`),
        );
  // Key the memo on the joined values — the arrays are re-derived each render.
  return useMemo(
    () => ({ requiredInstruments, requiredAuthors, requiredDifficulties }),
    [
      requiredInstruments.join(","),
      requiredAuthors.join(","),
      requiredDifficulties.join(","),
    ],
  );
};
