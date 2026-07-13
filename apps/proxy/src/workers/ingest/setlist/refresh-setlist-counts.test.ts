import type { PoolClient } from "pg";
import { describe, expect, it, vi } from "vitest";
import { refreshSetlistCounts } from "./refresh-setlist-counts.js";

// There's no Postgres harness in this suite (every test here is a unit test), so this pins the
// SQL shape rather than the rows: the regression it guards is a leaf aggregate that counts the
// uncharted rows the tracklist API hides (`count(*)` over `count(song_id)`), which made a setlist
// claim 117 songs and show 115.
const run = async (): Promise<Array<string>> => {
  const query = vi.fn().mockResolvedValue({ rows: [] });
  await refreshSetlistCounts({ query } as unknown as PoolClient);
  return query.mock.calls.map(([sql]) => (sql as string).replace(/\s+/g, " ").trim());
};

describe("refreshSetlistCounts", () => {
  it("counts only rows that resolved to a catalog song (NULL song_id skipped)", async () => {
    const [leaf] = await run();

    expect(leaf).toContain("count(song_id)");
    expect(leaf).not.toContain("count(*)");
  });

  it("rolls the parent up from its children's song_count", async () => {
    const [, parent] = await run();

    // the rollup sums the (already NULL-free) child counts, so it follows automatically
    expect(parent).toContain("sum(song_count)");
    expect(parent).toContain("count(*)"); // child_count — every child counts, matched or not
    expect(parent).toContain("parent_id IS NOT NULL");
  });

  it("issues exactly the two updates (idempotent, no per-setlist queries)", async () => {
    const calls = await run();

    expect(calls).toHaveLength(2);
    expect(calls.every((sql) => sql.startsWith("UPDATE"))).toBe(true);
  });
});
