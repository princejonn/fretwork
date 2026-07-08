import type { Pylon } from "@lindorm/pylon";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestPylon } from "../../../../__fixtures__/create-test-pylon.js";

describe("GET /v1/artists/:artistId", () => {
  let pylon: Pylon;
  beforeAll(async () => {
    pylon = await createTestPylon({
      Artist: [
        { id: "art_1", name: "Metallica", songCount: 192, albumCount: 34, version: 1 },
      ],
    });
  });
  afterAll(async () => {
    await pylon.stop();
  });

  it("returns one artist", async () => {
    const res = await request(pylon.callback).get("/v1/artists/art_1").expect(200);
    expect(res.body).toEqual({
      id: "art_1",
      name: "Metallica",
      art_url: null,
      song_count: 192,
      album_count: 34,
    });
  });

  it("404s for an unknown id", async () => {
    const res = await request(pylon.callback).get("/v1/artists/nope").expect(404);
    expect(res.body.error).toMatchObject({ code: "artist_not_found" });
  });
});
