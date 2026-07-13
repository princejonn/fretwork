import { QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import type { ReactNode } from "react";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createApiClient } from "../api-client";
import { ApiClientProvider } from "../provider";
import { createQueryClient } from "../query-client";
import { useCollectionSongs, type BulkCollectionKind } from "./use-collection-songs";

const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

const renderCollection = (kind: BulkCollectionKind, id: string) => {
  const client = createApiClient({ baseUrl: "http://localhost:53000" });
  const queryClient = createQueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <ApiClientProvider client={client}>{children}</ApiClientProvider>
    </QueryClientProvider>
  );
  return renderHook(() => useCollectionSongs(kind, id), { wrapper });
};

const page = (data: unknown[], hasMore: boolean, pageNum: number) => ({
  data,
  total: 999,
  page: pageNum,
  page_size: 200,
  total_pages: hasMore ? pageNum + 1 : pageNum,
  has_more: hasMore,
});

describe("useCollectionSongs", () => {
  it("pages an album's songs to exhaustion", async () => {
    server.use(
      http.get("http://localhost:53000/v1/albums/alb1/songs", ({ request }) => {
        const p = Number(new URL(request.url).searchParams.get("page"));
        return HttpResponse.json(
          p === 1
            ? page([{ id: "s1", name: "A", artist: "Ar", charts: [] }], true, 1)
            : page([{ id: "s2", name: "B", artist: "Ar", charts: [] }], false, 2),
        );
      }),
    );
    const { result } = renderCollection("album", "alb1");
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.map((s) => s.id)).toEqual(["s1", "s2"]);
  });

  it("skips unmatched setlist entries (no chart in our catalog)", async () => {
    server.use(
      http.get("http://localhost:53000/v1/setlists/set1/songs", () =>
        HttpResponse.json(
          page(
            [
              { name: "Matched", artist: "Ar", matched: true, song_id: "s9", charts: [] },
              {
                name: "Missing",
                artist: "Ar",
                matched: false,
                song_id: null,
                charts: [],
              },
            ],
            false,
            1,
          ),
        ),
      ),
    );
    const { result } = renderCollection("setlist", "set1");
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual([
      { id: "s9", name: "Matched", artist: "Ar", charts: [] },
    ]);
  });
});
