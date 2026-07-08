import type { Pylon } from "@lindorm/pylon";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestPylon } from "../../../__fixtures__/create-test-pylon.js";

describe("GET /v1/albums", () => {
  let pylon: Pylon;
  beforeAll(async () => {
    pylon = await createTestPylon({
      Album: [
        { id: "alb_1", name: "Master Of Puppets", artistId: "art_1", songCount: 13 },
        { id: "alb_2", name: "Dookie", artistId: "art_2", songCount: 15 },
      ],
    });
  });
  afterAll(async () => {
    await pylon.stop();
  });

  it("lists every album", async () => {
    const res = await request(pylon.callback).get("/v1/albums").expect(200);
    expect(res.body.total).toBe(2);
  });
});
