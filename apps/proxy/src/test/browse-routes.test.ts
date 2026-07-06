import type { Pylon } from "@lindorm/pylon";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestPylon } from "./create-test-pylon.js";

// Full-stack route tests: real pylon (query parse + coerce, snake<->camel
// transform, useSchema validation, path params, the route handler) over
// supertest, backed by an in-memory proteus stub. We assert the HTTP contract,
// not the DB sort.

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

  it("GET /v1/genres returns a snake_case paginated page (query coerced)", async () => {
    const res = await request(pylon.callback)
      .get("/v1/genres")
      .query({ page_size: 10 })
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
      art_url: null,
      song_count: 4366,
      chart_count: 6143,
    });
  });

  it("GET /v1/artists applies request defaults and projects the DTO", async () => {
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

  it("GET /v1/albums lists every album", async () => {
    const res = await request(pylon.callback).get("/v1/albums").expect(200);
    expect(res.body.total).toBe(2);
  });

  it("GET /v1/artists/:artistId/albums narrows by the path param", async () => {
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

  it("GET /v1/albums/:albumId returns one album", async () => {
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

  it("GET /v1/albums/:albumId 404s for an unknown id", async () => {
    const res = await request(pylon.callback).get("/v1/albums/nope").expect(404);
    expect(res.body.error).toMatchObject({ code: "album_not_found" });
  });

  it("GET /v1/artists/:artistId returns one artist", async () => {
    const res = await request(pylon.callback).get("/v1/artists/art_1").expect(200);
    expect(res.body).toEqual({
      id: "art_1",
      name: "Metallica",
      art_url: null,
      song_count: 192,
      album_count: 34,
    });
  });

  it("GET /v1/artists/:artistId 404s for an unknown id", async () => {
    const res = await request(pylon.callback).get("/v1/artists/nope").expect(404);
    expect(res.body.error).toMatchObject({ code: "artist_not_found" });
  });

  it("GET /v1/genres/:genreId returns one genre", async () => {
    const res = await request(pylon.callback).get("/v1/genres/gnr_1").expect(200);
    expect(res.body).toEqual({
      id: "gnr_1",
      name: "Metal",
      art_url: null,
      song_count: 4366,
      chart_count: 6143,
    });
  });

  it("GET /v1/genres/:genreId 404s for an unknown id", async () => {
    const res = await request(pylon.callback).get("/v1/genres/nope").expect(404);
    expect(res.body.error).toMatchObject({ code: "genre_not_found" });
  });

  it("tolerates an unknown sort field (drops it) rather than 400-ing", async () => {
    await request(pylon.callback)
      .get("/v1/genres")
      .query({ sort: "bogus:desc" })
      .expect(200);
  });

  it("accepts an ordered multi-sort", async () => {
    await request(pylon.callback)
      .get("/v1/genres")
      .query({ sort: "chartCount:desc,name:asc" })
      .expect(200);
  });

  it("rejects a pageSize over the max with 400", async () => {
    await request(pylon.callback)
      .get("/v1/artists")
      .query({ page_size: 9999 })
      .expect(400);
  });
});
