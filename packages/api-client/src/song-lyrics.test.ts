import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createApiClient } from "./api-client";
import { getSongLyrics } from "./song-lyrics";

const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

const client = createApiClient({ baseUrl: "http://localhost:53000" });
const url = "http://localhost:53000/v1/songs/:songId/lyrics";

/** The proxy's error envelope, as pylon actually serves it — conduit reconstructs it into a real
 *  @lindorm/errors instance, which is what `getSongLyrics` keys its 404→null mapping on. */
const pylonError = (code: string, name: string, status: number) =>
  HttpResponse.json(
    {
      __meta: { app: "Pylon" },
      error: {
        id: "err_1",
        code,
        data: {},
        message: "Song lyrics not found",
        name,
        support: "support",
        title: "Not Found",
      },
    },
    { status },
  );

describe("getSongLyrics", () => {
  it("returns the lyrics, camelCased off the snake_case wire", async () => {
    server.use(
      http.get(url, () =>
        HttpResponse.json({
          lrclib_id: 3396226,
          synced_lyrics: "[00:17.12] Say your prayers, little one",
          plain_lyrics: "Say your prayers, little one",
          instrumental: false,
          duration: 313,
        }),
      ),
    );

    await expect(getSongLyrics(client, "son_1")).resolves.toEqual({
      lrclibId: 3396226,
      syncedLyrics: "[00:17.12] Say your prayers, little one",
      plainLyrics: "Say your prayers, little one",
      instrumental: false,
      duration: 313,
    });
  });

  it("encodes the song id into the path", async () => {
    let path = "";
    server.use(
      http.get(url, ({ request }) => {
        path = new URL(request.url).pathname;
        return HttpResponse.json({
          lrclib_id: 1,
          synced_lyrics: null,
          plain_lyrics: "x",
          instrumental: false,
          duration: null,
        });
      }),
    );

    await getSongLyrics(client, "son/1");
    expect(path).toBe("/v1/songs/son%2F1/lyrics");
  });

  it("maps the proxy's 404 to null — a song without lyrics is normal, not an error", async () => {
    server.use(
      http.get(url, () => pylonError("song_lyrics_not_found", "NotFoundError", 404)),
    );

    await expect(getSongLyrics(client, "son_2")).resolves.toBeNull();
  });

  it("maps a bare 404 to null too — the guard keys on status, not the error envelope", async () => {
    // conduit builds the error class from ITS copy of @lindorm/errors, so `instanceof NotFoundError`
    // is false across the module boundary; only `status` survives it
    server.use(http.get(url, () => new HttpResponse(null, { status: 404 })));

    await expect(getSongLyrics(client, "son_2")).resolves.toBeNull();
  });

  it("rethrows a server error — an outage must not look like 'no lyrics'", async () => {
    server.use(http.get(url, () => pylonError("internal", "InternalServerError", 500)));

    await expect(getSongLyrics(client, "son_3")).rejects.toThrow();
  });
});
