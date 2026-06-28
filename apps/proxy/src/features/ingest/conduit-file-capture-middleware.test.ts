import { Conduit } from "@lindorm/conduit";
import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import nock from "nock";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createFileCaptureMiddleware } from "./conduit-file-capture-middleware.js";

const BASE = "https://api.enchor.us";

const client = (dir: string, offline = false): Conduit =>
  new Conduit({
    baseURL: BASE,
    middleware: [createFileCaptureMiddleware({ dir, offline })],
  });

describe("conduitFileCaptureMiddleware", () => {
  let dir: string;

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), "fretwork-capture-"));
    nock.disableNetConnect();
  });

  afterEach(async () => {
    nock.cleanAll();
    nock.enableNetConnect();
    await rm(dir, { recursive: true, force: true });
  });

  it("performs the live request and writes the response to disk on a miss", async () => {
    const scope = nock(BASE)
      .post("/search/advanced")
      .reply(201, { found: 2, data: [{ chartId: 1 }, { chartId: 2 }] });

    const res = await client(dir).post("/search/advanced", { body: { chartIdAfter: 0 } });

    expect(res.status).toBe(201);
    expect(res.data.found).toBe(2);
    expect(scope.isDone()).toBe(true);

    const files = await readdir(join(dir, "api.enchor.us", "search-advanced"));
    expect(files).toHaveLength(1);
    expect(files[0]).toMatch(/\.json$/);
  });

  it("replays from disk on an identical request without touching the network", async () => {
    nock(BASE)
      .post("/search/advanced")
      .reply(201, { found: 1, data: [{ chartId: 7 }] });
    await client(dir).post("/search/advanced", { body: { chartIdAfter: 0 } });
    expect(nock.isDone()).toBe(true); // first call consumed the only interceptor

    // No interceptor registered now + net disabled: any network call would throw.
    const res = await client(dir).post("/search/advanced", { body: { chartIdAfter: 0 } });
    expect(res.status).toBe(201);
    expect(res.data.data[0].chartId).toBe(7);
  });

  it("keys on the request body — a different cursor is a separate capture", async () => {
    nock(BASE)
      .post("/search/advanced", { chartIdAfter: 0 })
      .reply(201, { found: 1, data: [{ chartId: 1 }] });
    nock(BASE)
      .post("/search/advanced", { chartIdAfter: 250 })
      .reply(201, { found: 1, data: [{ chartId: 9 }] });

    const a = await client(dir).post("/search/advanced", { body: { chartIdAfter: 0 } });
    const b = await client(dir).post("/search/advanced", { body: { chartIdAfter: 250 } });

    expect(a.data.data[0].chartId).toBe(1);
    expect(b.data.data[0].chartId).toBe(9);

    const files = await readdir(join(dir, "api.enchor.us", "search-advanced"));
    expect(files).toHaveLength(2);
  });

  it("throws on a miss when offline instead of calling the network", async () => {
    await expect(
      client(dir, true).post("/search/advanced", { body: { chartIdAfter: 0 } }),
    ).rejects.toThrow(/offline/);
  });
});
