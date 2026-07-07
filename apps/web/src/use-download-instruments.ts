import { useConfig } from "@fretwork/api-client";
import type { ChartLike } from "@fretwork/platform";
import type { SongCardInstrument } from "@fretwork/ui";
import { useCallback, useMemo } from "react";
import { downloadInstruments } from "./chart-rows";
import { useSettings } from "./use-settings";

/**
 * `downloadInstruments` bound to the current settings + `/config` — the song card's "what you get"
 * instrument row. Returns a mapper any page feeds a song's `charts` (full `SongChart` or the narrow
 * list-endpoint charts — both are `ChartLike`); yields the auto-pick chart's tiered instruments.
 */
export const useDownloadInstruments = () => {
  const { settings } = useSettings();
  const config = useConfig();
  const instrumentMap = useMemo(
    () => new Map((config.data?.instruments ?? []).map((i) => [i.key, i])),
    [config.data],
  );
  return useCallback(
    <T extends ChartLike>(charts: T[]): SongCardInstrument[] =>
      downloadInstruments(charts, settings, instrumentMap),
    [settings, instrumentMap],
  );
};
