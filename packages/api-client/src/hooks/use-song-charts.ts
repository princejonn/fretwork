import type { SongChartsResponse } from "@fretwork/contract";
import { useCallback } from "react";
import { useApiClient } from "../provider";

/** The server caps a batch at 200 ids; chunk larger sets. */
const CHUNK = 200;

/**
 * Imperative fetcher for `POST /v1/songs/charts` — resolves full charts (with `downloadUrl`) for a
 * batch of song ids. Triggered on a bulk-download click, not bound to render, so it's a callback
 * rather than a query. Chunks larger id sets to the 200 cap and concatenates.
 */
export const useFetchSongCharts = (): ((
  ids: string[],
) => Promise<SongChartsResponse>) => {
  const client = useApiClient();
  return useCallback(
    async (ids: string[]) => {
      const out: SongChartsResponse = [];
      for (let i = 0; i < ids.length; i += CHUNK) {
        const chunk = ids.slice(i, i + CHUNK);
        if (!chunk.length) continue;
        const res = (
          await client.post<SongChartsResponse>("/v1/songs/charts", {
            body: { ids: chunk },
          })
        ).data;
        out.push(...res);
      }
      return out;
    },
    [client],
  );
};
