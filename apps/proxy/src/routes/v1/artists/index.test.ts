import type { Pylon } from "@lindorm/pylon";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestPylon } from "../../../__fixtures__/create-test-pylon.js";

describe("GET /v1/artists", () => {
  let pylon: Pylon;
  beforeAll(async () => {
    pylon = await createTestPylon({
      Artist: [
        { id: "art_1", name: "Metallica", songCount: 192, albumCount: 34, version: 1 },
        { id: "art_2", name: "Green Day", songCount: 220, albumCount: 30, version: 1 },
      ],
    });
  });
  afterAll(async () => {
    await pylon.stop();
  });

  it("applies request defaults and projects the DTO", async () => {
    const res = await request(pylon.callback).get("/v1/artists").expect(200);
    expect(res.body).toMatchObject({ page: 1, page_size: 50, total: 2 });
    expect(res.body.data[0]).toEqual({
      id: "art_1",
      name: "Metallica",
      art_url: null,
      song_count: 192,
      album_count: 34,
    });
  });

  it("rejects a pageSize over the max with 400", async () => {
    await request(pylon.callback)
      .get("/v1/artists")
      .query({ page_size: 9999 })
      .expect(400);
  });
});
