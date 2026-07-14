import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createApiClient } from "./api-client";
import { getLibraryLyrics } from "./library-lyrics";

const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

const client = createApiClient({ baseUrl: "http://localhost:53000" });
const url = "http://localhost:53000/v1/library/lyrics";

describe("getLibraryLyrics", () => {
  it("posts the song ids and camelCases the snake_case wire back", async () => {
    let body: any;
    server.use(
      http.post(url, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json([
          { song_id: "son_1", synced_lyrics: "[00:17.12] Say your prayers, little one" },
        ]);
      }),
    );

    await expect(getLibraryLyrics(client, ["son_1", "son_2"])).resolves.toEqual([
      { songId: "son_1", syncedLyrics: "[00:17.12] Say your prayers, little one" },
    ]);
    expect(body).toEqual({ song_ids: ["son_1", "son_2"] });
  });

  it("returns fewer rows than ids asked — songs without lyrics are simply absent", async () => {
    server.use(
      http.post(url, () =>
        HttpResponse.json([{ song_id: "son_2", synced_lyrics: "[00:02.00] two" }]),
      ),
    );

    const res = await getLibraryLyrics(client, ["son_1", "son_2", "son_3"]);
    // "we have lyrics for 1 of the 3 installed songs" — no nulls to filter, no 404 to catch
    expect(res).toHaveLength(1);
    expect(res[0].songId).toBe("son_2");
  });

  it("chunks past the server's 200-id cap and concatenates the batches", async () => {
    const batches: string[][] = [];
    server.use(
      http.post(url, async ({ request }) => {
        const { song_ids } = (await request.json()) as { song_ids: string[] };
        batches.push(song_ids);
        return HttpResponse.json(
          song_ids.map((id) => ({ song_id: id, synced_lyrics: `[00:00.00] ${id}` })),
        );
      }),
    );

    const ids = Array.from({ length: 450 }, (_, i) => `son_${i}`);
    const res = await getLibraryLyrics(client, ids);

    expect(batches.map((b) => b.length)).toEqual([200, 200, 50]);
    expect(res).toHaveLength(450);
    expect(res[449]).toEqual({ songId: "son_449", syncedLyrics: "[00:00.00] son_449" });
  });

  it("makes no request for an empty id list — the schema requires min(1)", async () => {
    // msw is configured with onUnhandledRequest: "error", so any request here would fail the test
    await expect(getLibraryLyrics(client, [])).resolves.toEqual([]);
  });

  it("rethrows a server error — an outage must not look like 'no lyrics'", async () => {
    server.use(
      http.post(url, () =>
        HttpResponse.json(
          {
            __meta: { app: "Pylon" },
            error: {
              id: "err_1",
              code: "internal",
              data: {},
              message: "boom",
              name: "InternalServerError",
              support: "support",
              title: "Internal Server Error",
            },
          },
          { status: 500 },
        ),
      ),
    );

    await expect(getLibraryLyrics(client, ["son_1"])).rejects.toThrow();
  });
});
