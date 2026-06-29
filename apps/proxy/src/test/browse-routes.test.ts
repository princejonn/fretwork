import type { Pylon } from "@lindorm/pylon";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestPylon } from "./create-test-pylon.js";

// Full-stack route tests: real pylon (body parse, snake<->camel transform,
// useSchema validation, the route handler) over supertest, backed by an
// in-memory proteus stub. We assert the HTTP contract, not the DB sort.

describe("browse routes", () => {
  let pylon: Pylon;

  beforeAll(async () => {
    pylon = await createTestPylon({
      Artist: [
        { id: "art_1", name: "Metallica", songCount: 192, albumCount: 34, version: 1 },
        { id: "art_2", name: "Green Day", songCount: 220, albumCount: 30, version: 1 },
      ],
      Genre: [
        { id: "gnr_1", name: "Metal", songCount: 4366, chartCount: 6143, version: 1 },
      ],
      Album: [
        {
          id: "alb_1",
          name: "Master Of Puppets",
          artistId: "art_1",
          year: "1986",
          albumArtMd5: "db9197",
          songCount: 13,
        },
        {
          id: "alb_2",
          name: "Dookie",
          artistId: "art_2",
          year: "1994",
          albumArtMd5: "aaa111",
          songCount: 15,
        },
      ],
    });
  });

  afterAll(async () => {
    await pylon.stop();
  });

  it("POST /v1/genres returns a snake_case paginated page", async () => {
    const res = await request(pylon.callback)
      .post("/v1/genres")
      .send({ page_size: 10 })
      .expect(200);

    expect(res.body).toMatchObject({
      page: 1,
      page_size: 10,
      total: 1,
      total_pages: 1,
      has_more: false,
    });
    expect(res.body.data[0]).toEqual({
      id: "gnr_1",
      name: "Metal",
      song_count: 4366,
      chart_count: 6143,
    });
  });

  it("POST /v1/artists applies request defaults and projects the DTO", async () => {
    const res = await request(pylon.callback).post("/v1/artists").send({}).expect(200);

    expect(res.body).toMatchObject({ page: 1, page_size: 50, total: 2 });
    expect(res.body.data.map((a: { name: string }) => a.name).sort()).toEqual([
      "Green Day",
      "Metallica",
    ]);
    expect(res.body.data[0]).toEqual({
      id: "art_1",
      name: "Metallica",
      song_count: 192,
      album_count: 34,
    });
  });

  it("POST /v1/albums narrows to one artist via artist_id (snake wire -> camel)", async () => {
    const res = await request(pylon.callback)
      .post("/v1/albums")
      .send({ artist_id: "art_1" })
      .expect(200);

    expect(res.body.total).toBe(1);
    expect(res.body.data[0]).toMatchObject({
      id: "alb_1",
      artist_id: "art_1",
      year: "1986",
      album_art_md5: "db9197",
      song_count: 13,
    });
  });

  it("rejects an invalid order value with 400", async () => {
    await request(pylon.callback).post("/v1/genres").send({ order: "bogus" }).expect(400);
  });

  it("rejects pageSize over the max with 400", async () => {
    await request(pylon.callback)
      .post("/v1/artists")
      .send({ page_size: 9999 })
      .expect(400);
  });
});
