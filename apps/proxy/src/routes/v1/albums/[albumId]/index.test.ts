import type { Pylon } from "@lindorm/pylon";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestPylon } from "../../../../__fixtures__/create-test-pylon.js";

describe("GET /v1/albums/:albumId", () => {
  let pylon: Pylon;
  beforeAll(async () => {
    pylon = await createTestPylon({
      // the handler resolves the album's artist name, so Artist rows are needed too
      Artist: [
        { id: "art_1", name: "Metallica", songCount: 192, albumCount: 34, version: 1 },
        { id: "art_2", name: "Green Day", songCount: 220, albumCount: 30, version: 1 },
      ],
      Album: [
        {
          id: "alb_2",
          name: "Dookie",
          artistId: "art_2",
          year: "1994",
          artUrl: "https://files.enchor.us/aaa111.jpg",
          songCount: 15,
        },
      ],
    });
  });
  afterAll(async () => {
    await pylon.stop();
  });

  it("returns one album", async () => {
    const res = await request(pylon.callback).get("/v1/albums/alb_2").expect(200);
    expect(res.body).toEqual({
      id: "alb_2",
      name: "Dookie",
      artist: "Green Day",
      artist_id: "art_2",
      year: "1994",
      art_url: "https://files.enchor.us/aaa111.jpg",
      song_count: 15,
    });
  });

  it("404s for an unknown id", async () => {
    const res = await request(pylon.callback).get("/v1/albums/nope").expect(404);
    expect(res.body.error).toMatchObject({ code: "album_not_found" });
  });
});
