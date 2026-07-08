import type { Pylon } from "@lindorm/pylon";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestPylon } from "../../../../__fixtures__/create-test-pylon.js";

describe("GET /v1/genres/:genreId", () => {
  let pylon: Pylon;
  beforeAll(async () => {
    pylon = await createTestPylon({
      Genre: [
        { id: "gnr_1", name: "Metal", songCount: 4366, chartCount: 6143, version: 1 },
      ],
    });
  });
  afterAll(async () => {
    await pylon.stop();
  });

  it("returns one genre", async () => {
    const res = await request(pylon.callback).get("/v1/genres/gnr_1").expect(200);
    expect(res.body).toEqual({
      id: "gnr_1",
      name: "Metal",
      art_url: null,
      song_count: 4366,
      chart_count: 6143,
    });
  });

  it("404s for an unknown id", async () => {
    const res = await request(pylon.callback).get("/v1/genres/nope").expect(404);
    expect(res.body.error).toMatchObject({ code: "genre_not_found" });
  });
});
