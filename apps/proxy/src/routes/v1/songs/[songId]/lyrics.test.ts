import type { Pylon } from "@lindorm/pylon";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestPylon } from "../../../../__fixtures__/create-test-pylon.js";

describe("GET /v1/songs/:songId/lyrics", () => {
  let pylon: Pylon;
  beforeAll(async () => {
    pylon = await createTestPylon({
      SongLyrics: [
        {
          id: "sly_1",
          songId: "son_1",
          lrclibId: 3396226,
          syncedLyrics: "[00:17.12] Say your prayers, little one",
          plainLyrics: "Say your prayers, little one",
          instrumental: false,
          duration: 313,
          matchedArtist: "Metallica",
          matchedTitle: "Enter Sandman",
          source: "get",
          status: "matched",
          attempts: 1,
        },
        // the worker's cursor row for a song LRCLIB had nothing for — must never be served
        {
          id: "sly_2",
          songId: "son_2",
          lrclibId: null,
          syncedLyrics: null,
          plainLyrics: null,
          instrumental: false,
          duration: null,
          status: "no_match",
          attempts: 1,
        },
      ],
    });
  });
  afterAll(async () => {
    await pylon.stop();
  });

  it("returns the matched lyrics, snake_cased on the wire", async () => {
    const res = await request(pylon.callback).get("/v1/songs/son_1/lyrics").expect(200);
    expect(res.body).toEqual({
      lrclib_id: 3396226,
      synced_lyrics: "[00:17.12] Say your prayers, little one",
      plain_lyrics: "Say your prayers, little one",
      instrumental: false,
      duration: 313,
    });
  });

  it("runs through the response cache — lyrics are public + stable", async () => {
    const res = await request(pylon.callback).get("/v1/songs/son_1/lyrics").expect(200);
    // the test pylon configures no cache store, so useCache reports DISABLED rather than emitting
    // Cache-Control; the header's presence is what proves the route is wrapped in it at all.
    expect(res.headers["x-pylon-cache"]).toBe("DISABLED");
  });

  it("404s when the song has only a no_match cursor row", async () => {
    const res = await request(pylon.callback).get("/v1/songs/son_2/lyrics").expect(404);
    expect(res.body.error).toMatchObject({ code: "song_lyrics_not_found" });
  });

  it("404s for an unknown song id", async () => {
    const res = await request(pylon.callback).get("/v1/songs/nope/lyrics").expect(404);
    expect(res.body.error).toMatchObject({ code: "song_lyrics_not_found" });
  });
});
