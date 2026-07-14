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

/**
 * The ids-only twin of `POST /v1/library/lyrics`. It exists so the desktop Library's "Add lyrics (N)"
 * action can be honest — N must be the charts we can REALLY fix, and the action hidden at zero. So the
 * contract that matters here is: **it must agree exactly with the full endpoint** (same "can we inject
 * this?" rule), and it must never leak an LRC blob.
 */
describe("POST /v1/library/lyrics/available", () => {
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

  it("returns the ids of the injectable songs only — and no lyrics", async () => {
    const res = await request(pylon.callback)
      .post("/v1/library/lyrics/available")
      .send({ song_ids: ["son_1", "son_2", "son_3", "son_4", "son_5", "son_unknown"] })
      .expect(200);

    // instrumental / plain-only / no_match / unknown are absent — exactly as the full endpoint drops them
    expect(res.body).toEqual(["son_1", "son_2"]);
    // the whole point is to answer "how many?" without moving multi-KB LRC blobs on page load
    expect(JSON.stringify(res.body)).not.toContain("[00:");
  });

  it("returns an empty array when we can fix NONE of them — the UI then hides the action", async () => {
    const res = await request(pylon.callback)
      .post("/v1/library/lyrics/available")
      .send({ song_ids: ["son_3", "son_4", "son_5"] })
      .expect(200);

    expect(res.body).toEqual([]);
  });

  it("is NOT cached — the body is a per-user library, so a cache key on it would never hit", async () => {
    const res = await request(pylon.callback)
      .post("/v1/library/lyrics/available")
      .send({ song_ids: ["son_1"] })
      .expect(200);

    expect(res.headers["x-pylon-cache"]).toBeUndefined();
  });

  it("rejects an empty batch", async () => {
    await request(pylon.callback)
      .post("/v1/library/lyrics/available")
      .send({ song_ids: [] })
      .expect(400);
  });

  it("rejects a batch over the 200-id cap — the client chunks larger libraries", async () => {
    await request(pylon.callback)
      .post("/v1/library/lyrics/available")
      .send({ song_ids: Array.from({ length: 201 }, (_, i) => `son_${i}`) })
      .expect(400);
  });
});
