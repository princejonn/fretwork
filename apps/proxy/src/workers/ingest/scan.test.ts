import { Conduit } from "@lindorm/conduit";
import nock from "nock";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { scanByCursor, type ScanPage } from "./scan.js";

const BASE = "https://api.enchor.us";

const client = (): Conduit => new Conduit({ baseURL: BASE });

describe("scanByCursor", () => {
  beforeEach(() => nock.disableNetConnect());
  afterEach(() => {
    nock.cleanAll();
    nock.enableNetConnect();
  });

  it("pages by chartIdAfter, dedupes boundary rows, and stops on a short page", async () => {
    // page 1: full page → advance cursor to 20
    nock(BASE)
      .post("/search/advanced", (b) => b.chartIdAfter === 1 && b.per_page === 2)
      .reply(201, { found: 4, data: [{ chartId: 10 }, { chartId: 20 }] });
    // page 2: full page WITH a boundary duplicate (30 twice) → unique [30], advance to 30
    nock(BASE)
      .post("/search/advanced", (b) => b.chartIdAfter === 20)
      .reply(201, { found: 4, data: [{ chartId: 30 }, { chartId: 30 }] });
    // page 3: short page → last
    nock(BASE)
      .post("/search/advanced", (b) => b.chartIdAfter === 30)
      .reply(201, { found: 4, data: [{ chartId: 40 }] });

    const seen: ScanPage[] = [];
    const result = await scanByCursor({
      client: client(),
      perPage: 2,
      onPage: (p) => void seen.push(p),
    });

    expect(result).toEqual({ pages: 3, uniqueCharts: 4, lastCursor: 40, found: 4 });
    expect(seen.map((p) => p.cursor)).toEqual([1, 20, 30]);
    expect(seen[1].uniqueChartIds).toEqual([30]); // boundary dup collapsed
    expect(seen[1].rawCount).toBe(2);
    expect(nock.isDone()).toBe(true);
  });

  it("merges baseBody into every request (delta uses modifiedAfter)", async () => {
    nock(BASE)
      .post(
        "/search/advanced",
        (b) => b.modifiedAfter === "2026-06-01" && b.chartIdAfter === 1,
      )
      .reply(201, { found: 1, data: [{ chartId: 99 }] });

    const result = await scanByCursor({
      client: client(),
      perPage: 250,
      baseBody: { modifiedAfter: "2026-06-01" },
    });

    expect(result.uniqueCharts).toBe(1);
    expect(result.lastCursor).toBe(99);
    expect(nock.isDone()).toBe(true);
  });

  it("clamps the first cursor to 1 (enchor rejects chartIdAfter <= 0)", async () => {
    nock(BASE)
      .post("/search/advanced", (b) => b.chartIdAfter === 1)
      .reply(201, { found: 0, data: [] });

    const result = await scanByCursor({ client: client(), startAfter: 0 });

    expect(result.pages).toBe(0);
    expect(nock.isDone()).toBe(true);
  });
});
