import { useApiClient } from "@fretwork/api-client";
import type { SongPreviewResponse } from "@fretwork/contract";
import { PlayerProvider, type PlayerTrack } from "@fretwork/ui";
import { useQueryClient } from "@tanstack/react-query";
import { useCallback, type FC, type PropsWithChildren } from "react";

/** Wires the app-wide {@link PlayerProvider} to the API: resolves a song id to a playable track via
 *  the lean `GET /v1/songs/:id/preview` endpoint (cached). Keeps `ui` free of the api client — the
 *  player just needs an id, this supplies the "load it" capability. */
export const PlayerProviderContainer: FC<PropsWithChildren> = ({ children }) => {
  const client = useApiClient();
  const queryClient = useQueryClient();

  const loadTrack = useCallback(
    async (songId: string): Promise<PlayerTrack | null> => {
      try {
        const data = await queryClient.fetchQuery({
          queryKey: ["song-preview", songId],
          queryFn: async () =>
            (
              await client.get<SongPreviewResponse>(
                `/v1/songs/${encodeURIComponent(songId)}/preview`,
              )
            ).data,
          staleTime: 5 * 60_000,
        });
        return {
          id: songId,
          title: data.title,
          subtitle: data.subtitle,
          imageUrl: data.imageUrl,
          url: data.url,
          provider: data.provider,
        };
      } catch {
        // 404 (no preview) or a transient error → not playable.
        return null;
      }
    },
    [client, queryClient],
  );

  return <PlayerProvider loadTrack={loadTrack}>{children}</PlayerProvider>;
};
