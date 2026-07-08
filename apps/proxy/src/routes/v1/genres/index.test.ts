import type { Pylon } from "@lindorm/pylon";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestPylon } from "../../../__fixtures__/create-test-pylon.js";

// Full-stack route test: real pylon (query parse + coerce, snake<->camel transform, useSchema
// validation, the handler) over supertest, backed by an in-memory proteus stub. Asserts the HTTP
// contract, not the DB sort.
describe("GET /v1/genres", () => {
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

  it("returns a snake_case paginated page (query coerced)", async () => {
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
});
