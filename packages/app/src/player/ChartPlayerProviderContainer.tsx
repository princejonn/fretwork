import { useApiClient } from "@fretwork/api-client";
import type { ChartPreviewResponse } from "@fretwork/contract";
import { pickPreviewInstrument } from "@fretwork/platform";
import {
  ChartPlayerProvider,
  type ChartPlayerTrack,
  type ChartPreviewTarget,
} from "@fretwork/ui";
import { useQueryClient } from "@tanstack/react-query";
import { useCallback, type FC, type PropsWithChildren } from "react";
import { usePlatform } from "../platform/platform-context";

// Hardest first — the difficulty we default a targeted instrument to.
const DIFFICULTY_ORDER = ["expert", "hard", "medium", "easy"];

/** Wires the app-wide {@link ChartPlayerProvider} to the API + settings: resolves a chart id to a
 *  renderable track via `GET /v1/charts/:id/preview` (cached), then picks WHICH instrument/difficulty
 *  to render from the user's settings priority — the same priority that drives the download pick.
 *  Keeps `ui` free of the api client + settings store. */
export const ChartPlayerProviderContainer: FC<PropsWithChildren> = ({ children }) => {
  const client = useApiClient();
  const queryClient = useQueryClient();
  const { settingsStore } = usePlatform();

  const loadChart = useCallback(
    async (
      chartId: string,
      target?: ChartPreviewTarget,
    ): Promise<ChartPlayerTrack | null> => {
      try {
        const data = await queryClient.fetchQuery({
          queryKey: ["chart-preview", chartId],
          queryFn: async () =>
            (
              await client.get<ChartPreviewResponse>(
                `/v1/charts/${encodeURIComponent(chartId)}/preview`,
              )
            ).data,
          staleTime: 5 * 60_000,
        });
        // A specific instrument was requested (the popover's per-instrument view) → use it if it's
        // playable; otherwise fall back to the settings pick. Read settings fresh so the default
        // always reflects the current instrument priority.
        const targeted = target
          ? data.instruments.find((i) => i.instrument === target.instrument)
          : undefined;
        const pick = targeted
          ? {
              instrument: targeted.instrument,
              difficulty:
                target?.difficulty && targeted.difficulties.includes(target.difficulty)
                  ? target.difficulty
                  : (DIFFICULTY_ORDER.find((d) => targeted.difficulties.includes(d)) ??
                    targeted.difficulties[0]),
            }
          : pickPreviewInstrument(data.instruments, settingsStore.get());
        if (!pick) return null;
        return {
          chartId,
          sngUrl: data.sngUrl,
          title: data.title,
          subtitle: data.subtitle,
          imageUrl: data.imageUrl,
          instrument: pick.instrument,
          difficulty: pick.difficulty,
        };
      } catch {
        // 404 (unknown / nothing playable) or a transient error → not previewable.
        return null;
      }
    },
    [client, queryClient, settingsStore],
  );

  return <ChartPlayerProvider loadChart={loadChart}>{children}</ChartPlayerProvider>;
};
