import type { Pylon } from "@lindorm/pylon";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestPylon } from "../../../../__fixtures__/create-test-pylon.js";

describe("GET /v1/artists/:artistId/albums", () => {
  let pylon: Pylon;
  beforeAll(async () => {
    pylon = await createTestPylon({
      Album: [
        {
          id: "alb_1",
          name: "Master Of Puppets",
          artistId: "art_1",
          year: "1986",
          artUrl: "https://files.enchor.us/db9197.jpg",
          songCount: 13,
        },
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

  it("narrows by the path param", async () => {
    const res = await request(pylon.callback).get("/v1/artists/art_1/albums").expect(200);
    expect(res.body.total).toBe(1);
    expect(res.body.data[0]).toMatchObject({
      id: "alb_1",
      artist_id: "art_1",
      year: "1986",
      art_url: "https://files.enchor.us/db9197.jpg",
      song_count: 13,
    });
  });
});
