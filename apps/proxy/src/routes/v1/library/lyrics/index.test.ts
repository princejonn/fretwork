import type { Pylon } from "@lindorm/pylon";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestPylon } from "../../../../__fixtures__/create-test-pylon.js";

const lyricsRow = (over: Record<string, unknown>) => ({
  lrclibId: 3396226,
  syncedLyrics: "[00:17.12] Say your prayers, little one",
  plainLyrics: "Say your prayers, little one",
  instrumental: false,
  duration: 313,
  status: "matched",
  attempts: 1,
  ...over,
});

describe("POST /v1/library/lyrics", () => {
  let pylon: Pylon;
  beforeAll(async () => {
    pylon = await createTestPylon({
      SongLyrics: [
        lyricsRow({ id: "sly_1", songId: "son_1" }),
        lyricsRow({ id: "sly_2", songId: "son_2", syncedLyrics: "[00:02.00] two" }),
        // instrumental: a real match, but no words to inject
        lyricsRow({
          id: "sly_3",
          songId: "son_3",
          instrumental: true,
          syncedLyrics: null,
          plainLyrics: null,
        }),
        // plain-only: no timestamps, so nothing we can sync into a chart
        lyricsRow({ id: "sly_4", songId: "son_4", syncedLyrics: null }),
        // the worker's cursor row for a song LRCLIB had nothing for
        lyricsRow({
          id: "sly_5",
          songId: "son_5",
          status: "no_match",
          lrclibId: null,
          syncedLyrics: null,
          plainLyrics: null,
        }),
      ],
    });
  });
  afterAll(async () => {
    await pylon.stop();
  });

  it("serves the injectable songs only, snake_cased on the wire", async () => {
    const res = await request(pylon.callback)
      .post("/v1/library/lyrics")
      .send({ song_ids: ["son_1", "son_2", "son_3", "son_4", "son_5", "son_unknown"] })
      .expect(200);

    // instrumental / plain-only / no_match / unknown are absent — no nulls, no error
    expect(res.body).toEqual([
      { song_id: "son_1", synced_lyrics: "[00:17.12] Say your prayers, little one" },
      { song_id: "son_2", synced_lyrics: "[00:02.00] two" },
    ]);
  });

  it("returns an empty array when none of the songs has usable lyrics", async () => {
    const res = await request(pylon.callback)
      .post("/v1/library/lyrics")
      .send({ song_ids: ["son_3", "son_4", "son_5"] })
      .expect(200);

    expect(res.body).toEqual([]);
  });

  it("is NOT cached — the body is a per-user library, so a cache key on it would never hit", async () => {
    const res = await request(pylon.callback)
      .post("/v1/library/lyrics")
      .send({ song_ids: ["son_1"] })
      .expect(200);

    // useCache always sets this header (DISABLED under the test pylon's cache-less store), so its
    // ABSENCE is what proves the route isn't wrapped in it — same call as /v1/library/resolve
    expect(res.headers["x-pylon-cache"]).toBeUndefined();
  });

  it("rejects an empty batch (the client should not call it with nothing)", async () => {
    await request(pylon.callback)
      .post("/v1/library/lyrics")
      .send({ song_ids: [] })
      .expect(400);
  });

  it("rejects a batch over the 200-id cap — the client chunks larger libraries", async () => {
    await request(pylon.callback)
      .post("/v1/library/lyrics")
      .send({ song_ids: Array.from({ length: 201 }, (_, i) => `son_${i}`) })
      .expect(400);
  });
});
