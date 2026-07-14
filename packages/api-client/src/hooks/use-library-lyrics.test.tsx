import { renderHook } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import type { ReactNode } from "react";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createApiClient } from "../api-client";
import { ApiClientProvider } from "../provider";
import { useFetchLibraryLyrics } from "./use-library-lyrics";

const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

const url = "http://localhost:53000/v1/library/lyrics";

const renderFetcher = () => {
  const client = createApiClient({ baseUrl: "http://localhost:53000" });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <ApiClientProvider client={client}>{children}</ApiClientProvider>
  );
  return renderHook(() => useFetchLibraryLyrics(), { wrapper });
};

describe("useFetchLibraryLyrics", () => {
  it("fetches on demand, not on render — nothing is requested until it is called", async () => {
    let calls = 0;
    server.use(
      http.post(url, () => {
        calls++;
        return HttpResponse.json([
          { song_id: "son_1", synced_lyrics: "[00:17.12] Say your prayers, little one" },
        ]);
      }),
    );

    const { result } = renderFetcher();
    expect(calls).toBe(0); // the user hasn't clicked "add lyrics" yet

    await expect(result.current(["son_1", "son_2"])).resolves.toEqual([
      { songId: "son_1", syncedLyrics: "[00:17.12] Say your prayers, little one" },
    ]);
    expect(calls).toBe(1);
  });

  it("resolves an empty array when none of the installed songs has lyrics", async () => {
    server.use(http.post(url, () => HttpResponse.json([])));

    const { result } = renderFetcher();
    await expect(result.current(["son_1"])).resolves.toEqual([]);
  });

  it("keeps a stable identity across renders (safe in a deps array)", () => {
    const { result, rerender } = renderFetcher();
    const first = result.current;
    rerender();
    expect(result.current).toBe(first);
  });
});
