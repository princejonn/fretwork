import type { RequiredParams } from "@fretwork/api-client";
import { useMemo } from "react";
import { useSettings } from "./use-settings";

/**
 * The user's opinionated-browse filter, derived from local settings: required instrument keys (a chart
 * must cover them ALL) + required author ids (a chart by ANY qualifies). Empty arrays when nothing is
 * required, so the browse hooks omit the params and hit the proxy's cached unfiltered path. Search
 * never uses this — it stays pure.
 */
export const useRequiredParams = (): RequiredParams => {
  const { settings } = useSettings();
  const requiredInstruments = settings.instruments
    .filter((i) => i.required)
    .map((i) => i.key);
  const requiredAuthors = settings.authorPriority
    .filter((a) => a.required)
    .map((a) => a.id);
  // Key the memo on the joined values — the arrays are re-derived each render.
  return useMemo(
    () => ({ requiredInstruments, requiredAuthors }),
    [requiredInstruments.join(","), requiredAuthors.join(",")],
  );
};
