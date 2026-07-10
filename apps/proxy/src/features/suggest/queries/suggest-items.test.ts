import type { IProteusSession } from "@lindorm/proteus";
import { describe, expect, it, vi } from "vitest";
import { resolveItems, suggestItems } from "./suggest-items.js";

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

  it("author ranks by chart_count + carries the `official` flag; other kinds omit it", async () => {
    const author = fakeSource([
      { id: "aut_1", name: "Harmonix", songs: 2806, official: true },
    ]);
    expect(await suggestItems(author.source, "author", "harmon", 20)).toEqual([
      { id: "aut_1", name: "Harmonix", songs: 2806, official: true },
    ]);
    expect(author.calls[0].sql).toContain('FROM "Author"');
    expect(author.calls[0].sql).toContain("is_official AS official");

    // A non-author row has no `official` column → the key is omitted (not `undefined`).
    const artist = fakeSource([{ id: "art_1", name: "Metallica", songs: 192 }]);
    expect(await suggestItems(artist.source, "artist", "meta", 20)).toEqual([
      { id: "art_1", name: "Metallica", songs: 192 },
    ]);
  });

  it("source has no entity — a live distinct-song count, the pack name as the id", async () => {
    const { source, calls } = fakeSource([]);
    await suggestItems(source, "source", "rock", 20);
    expect(calls[0].sql).toContain('FROM "Chart"');
    expect(calls[0].sql).toContain("source AS id");
    expect(calls[0].sql).toContain("COUNT(DISTINCT song_id)");
  });
});

describe("resolveItems", () => {
  it("resolves names by id (id = ANY), coerces songs; releases", async () => {
    const { source, calls, release } = fakeSource([
      { id: "art_1", name: "The Beatles", songs: "310" },
    ]);
    const items = await resolveItems(source, "artist", ["art_1", "art_2"]);

    expect(items).toEqual([{ id: "art_1", name: "The Beatles", songs: 310 }]);
    expect(release).toHaveBeenCalledOnce();
    const [{ sql, params }] = calls;
    expect(sql).toContain('FROM "Artist"');
    expect(sql).toContain("id = ANY($1)");
    expect(sql).not.toContain("ILIKE"); // resolve, not typeahead
    expect(params).toEqual([["art_1", "art_2"]]);
  });

  it("short-circuits to [] for no ids (no DB round-trip)", async () => {
    const { source, calls } = fakeSource([]);
    expect(await resolveItems(source, "artist", [])).toEqual([]);
    expect(calls).toHaveLength(0);
  });

  it("resolves the `source` kind by its pack-name id (source = ANY)", async () => {
    const { source, calls } = fakeSource([
      { id: "Rock Band 3", name: "Rock Band 3", songs: 83 },
    ]);
    const items = await resolveItems(source, "source", ["Rock Band 3"]);
    expect(items).toEqual([{ id: "Rock Band 3", name: "Rock Band 3", songs: 83 }]);
    const [{ sql, params }] = calls;
    expect(sql).toContain('FROM "Chart"');
    expect(sql).toContain("source = ANY($1)");
    expect(params).toEqual([["Rock Band 3"]]);
  });
});
