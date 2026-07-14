import { renderHook } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import type { ReactNode } from "react";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createApiClient } from "../api-client";
import { ApiClientProvider } from "../provider";
import { useFetchSongLyrics } from "./use-song-lyrics";

const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

const url = "http://localhost:53000/v1/songs/:songId/lyrics";

const renderFetcher = () => {
  const client = createApiClient({ baseUrl: "http://localhost:53000" });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <ApiClientProvider client={client}>{children}</ApiClientProvider>
  );
  return renderHook(() => useFetchSongLyrics(), { wrapper });
};

describe("useFetchSongLyrics", () => {
  it("fetches on demand, not on render — nothing is requested until it is called", async () => {
    let calls = 0;
    server.use(
      http.get(url, () => {
        calls++;
        return HttpResponse.json({
          lrclib_id: 3396226,
          synced_lyrics: "[00:17.12] Say your prayers, little one",
          plain_lyrics: "Say your prayers, little one",
          instrumental: false,
          duration: 313,
        });
      }),
    );

    const { result } = renderFetcher();
    expect(calls).toBe(0); // the download hasn't happened yet

    await expect(result.current("son_1")).resolves.toEqual({
      lrclibId: 3396226,
      syncedLyrics: "[00:17.12] Say your prayers, little one",
      plainLyrics: "Say your prayers, little one",
      instrumental: false,
      duration: 313,
    });
    expect(calls).toBe(1);
  });

  it("resolves null when the song has no lyrics", async () => {
    server.use(http.get(url, () => new HttpResponse(null, { status: 404 })));

    const { result } = renderFetcher();
    await expect(result.current("son_2")).resolves.toBeNull();
  });

  it("keeps a stable identity across renders (safe in a deps array)", () => {
    const { result, rerender } = renderFetcher();
    const first = result.current;
    rerender();
    expect(result.current).toBe(first);
  });
});
