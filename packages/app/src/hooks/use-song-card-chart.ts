import { useConfig } from "@fretwork/api-client";
import type { ChartLike } from "@fretwork/platform";
import { useCallback, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { downloadCardChart, type SongCardChartData } from "../utils/chart-rows";
import { useSettings } from "./use-settings";

export interface SongCardChartBinding extends SongCardChartData {
  /** Readable tooltip for the difficulty badge (e.g. "Difficulties: Hard, Expert"). */
  difficultyLabel?: string;
  /** Accessible label for the featured-author line (e.g. "Chart by Neversoft"). */
  authorLabel?: string;
  /** Header for the author popover (e.g. "Chart by"). */
  authorByLabel: string;
}

/**
 * `downloadCardChart` bound to the current settings + `/config` — the song card's "what you get" row
 * (tiered instruments) plus the picked chart's difficulty coverage + a readable badge label. Returns
 * a mapper any page/container feeds a song's `charts` (full `SongChart` or the narrow list-endpoint
 * charts — both `ChartLike`).
 */
export const useSongCardChart = () => {
  const { settings } = useSettings();
  const config = useConfig();
  const { t } = useTranslation();
  const instrumentMap = useMemo(
    () => new Map((config.data?.instruments ?? []).map((i) => [i.key, i])),
    [config.data],
  );
  const difficultyLabels = useMemo(
    () => new Map((config.data?.difficulties ?? []).map((d) => [d.key, d.label])),
    [config.data],
  );
  return useCallback(
    <T extends ChartLike>(charts: T[]): SongCardChartBinding => {
      const data = downloadCardChart(charts, settings, instrumentMap);
      return {
        ...data,
        difficultyLabel: data.difficulty.length
          ? t("song.difficulties", {
              list: data.difficulty.map((d) => difficultyLabels.get(d) ?? d).join(", "),
            })
          : undefined,
        authorLabel: data.author
          ? t("song.chartBy", { author: data.author.name })
          : undefined,
        authorByLabel: t("song.chartByLabel"),
      };
    },
    [settings, instrumentMap, difficultyLabels, t],
  );
};
