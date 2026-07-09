import type { IProteusSession } from "@lindorm/proteus";
import { describe, expect, it, vi } from "vitest";
import { suggestItems } from "./suggest-items.js";

// A fake single-client source that records the query + args and returns canned rows.
const fakeSource = (rows: Array<Record<string, unknown>>) => {
  const calls: Array<{ sql: string; params: unknown[] }> = [];
  const release = vi.fn();
  const query = vi.fn((sql: string, params: unknown[]) => {
    calls.push({ sql, params });
    return Promise.resolve({ rows });
  });
  const source = {
    client: vi.fn(() => Promise.resolve({ query, release })),
  } as unknown as IProteusSession;
  return { source, calls, release };
};

describe("suggestItems", () => {
  it("queries the kind's table, ranks by song count, escapes the term, coerces songs; releases", async () => {
    const { source, calls, release } = fakeSource([
      { id: "art_1", name: "Metallica", songs: "192" }, // pg returns count as string
    ]);
    const items = await suggestItems(source, "artist", "meta%llic", 5);

    expect(items).toEqual([{ id: "art_1", name: "Metallica", songs: 192 }]);
    expect(release).toHaveBeenCalledOnce();
    const [{ sql, params }] = calls;
    expect(sql).toContain('FROM "Artist"');
    expect(sql).toContain("name ILIKE $1");
    expect(sql).toContain("ORDER BY songs DESC");
    expect(sql).toContain("LIMIT $2");
    expect(params).toEqual(["%meta\\%llic%", 5]); // LIKE wildcard in the term is escaped
  });

  it("author ranks by chart_count as its song measure", async () => {
    const { source, calls } = fakeSource([]);
    await suggestItems(source, "author", "harmon", 20);
    expect(calls[0].sql).toContain('FROM "Author"');
    expect(calls[0].sql).toContain("chart_count AS songs");
  });

  it("source has no entity — a live distinct-song count, the pack name as the id", async () => {
    const { source, calls } = fakeSource([]);
    await suggestItems(source, "source", "rock", 20);
    expect(calls[0].sql).toContain('FROM "Chart"');
    expect(calls[0].sql).toContain("source AS id");
    expect(calls[0].sql).toContain("COUNT(DISTINCT song_id)");
  });
});
