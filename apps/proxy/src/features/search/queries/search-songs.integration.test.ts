import { searchResponseSchema } from "@fretwork/contract";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

// DB-backed: runs against a loaded Postgres. Opt-in (the default `vitest run`
// stays hermetic) — enable with DB_TESTS=1 and a synced + loaded database. Run:
//   set -a; . ./.env; set +a; DB_TESTS=1 npx vitest run integration
// (sourcing .env supplies the config secrets that vitest's NODE_ENV=test hides).
// The source/config graph is imported lazily so this file collects cleanly when
// the suite is skipped (top-level config loading would otherwise throw).
const RUN = !!process.env.DB_TESTS;

describe.skipIf(!RUN)("searchSongs [integration]", () => {
  let source: (typeof import("../../../proteus/postgres/source.js"))["source"];
  let searchSongs: (typeof import("./search-songs.js"))["searchSongs"];
  let session: ReturnType<typeof source.session>;

  beforeAll(async () => {
    ({ source } = await import("../../../proteus/postgres/source.js"));
    ({ searchSongs } = await import("./search-songs.js"));
    await source.connect();
    session = source.session();
  });
  afterAll(async () => {
    if (source) await source.disconnect();
  });

  const search = (over: Record<string, unknown> = {}) =>
    searchSongs(session, { page: 1, pageSize: 10, ...over } as never);

  it("returns a contract-valid paginated page of songs", async () => {
    const res = await search();
    expect(searchResponseSchema.safeParse(res).success).toBe(true);
    expect(res.total).toBeGreaterThan(0);
    expect(res.data.length).toBeGreaterThan(0);
    // default order is relevance: totalCharts non-increasing across the page
    const counts = res.data.map((s) => s.totalCharts);
    expect([...counts].sort((a, b) => b - a)).toEqual(counts);
  });

  it("narrows by a fuzzy source filter to a subset with matching charts attached", async () => {
    // The narrow search payload drops per-chart `source`, so we prove the filter narrows (fewer
    // songs, each still with matching charts attached); the per-chart source match is covered by
    // chart-fragment.test.ts.
    const all = await search();
    const res = await search({
      source: [{ value: "rock band network", match: "fuzzy" }],
    });
    expect(res.total).toBeGreaterThan(0);
    expect(res.total).toBeLessThanOrEqual(all.total);
    for (const song of res.data) expect(song.chartCount).toBeGreaterThan(0);
  });

  it("honors req.sort — field and direction both change the order", async () => {
    // PG en_US.utf8 collation isn't replicable in JS, so prove sort is *honored*
    // (not the old hardcoded chartCount) by comparing orderings, not exact strings.
    const keys = async (over: Record<string, unknown>) =>
      (await search(over)).data.map((s) => s.songKey);
    const relevance = await keys({});
    const nameAsc = await keys({ sort: { field: "name", dir: "asc" } });
    const nameDesc = await keys({ sort: { field: "name", dir: "desc" } });
    expect(nameAsc).not.toEqual(relevance); // sort field takes effect
    expect(nameAsc).not.toEqual(nameDesc); // direction takes effect
  });

  it("narrows by an instrument filter (guitar) to fewer songs than unfiltered", async () => {
    const all = await search();
    const guitar = await search({ instruments: { values: ["guitar"] } });
    expect(guitar.total).toBeGreaterThan(0);
    expect(guitar.total).toBeLessThanOrEqual(all.total);
    for (const song of guitar.data) expect(song.chartCount).toBeGreaterThan(0);
  });

  it("narrows by a difficulties filter (backed by ChartDifficulty)", async () => {
    const all = await search();
    const expert = await search({ difficulties: { values: ["expert"] } });
    expect(expert.total).toBeGreaterThan(0);
    expect(expert.total).toBeLessThanOrEqual(all.total);
    // an unknown difficulty resolves to no ids -> no matches
    const none = await search({ difficulties: { values: ["nope"] } });
    expect(none.total).toBe(0);
  });

  it("narrows by a setlist: parent expands to children, role narrows, child is direct", async () => {
    const { Setlist } = await import("../../../proteus/postgres/entities/index.js");
    const slug = (s: string) =>
      session
        .repository(Setlist)
        .find({ slug: s })
        .then((x) => x[0]);
    const parent = await slug("rock-band-3");
    const official = await slug("rock-band-3-official");
    const store = await slug("rock-band-3-store");
    expect(parent && official && store).toBeTruthy();

    const total = (over: Record<string, unknown>) => search(over).then((r) => r.total);
    const all = await total({ setlists: [{ id: parent!.id }] });
    const off = await total({ setlists: [{ id: official!.id }] });
    const sto = await total({ setlists: [{ id: store!.id }] });

    expect(off).toBeGreaterThan(0);
    expect(sto).toBeGreaterThan(0);
    expect(all).toBe(off + sto); // parent = union of its (disjoint) children
    expect(await total({ setlists: [{ id: parent!.id, roles: ["official"] }] })).toBe(
      off,
    );
  });

  it("rejects an unbacked sort field with a 400", async () => {
    await expect(search({ sort: { field: "album", dir: "asc" } })).rejects.toThrow(
      /not yet supported/i,
    );
  });
});
