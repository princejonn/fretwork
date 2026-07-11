import type { IProteusSession } from "@lindorm/proteus";
import { describe, expect, it, vi } from "vitest";
import {
  andFragments,
  buildRequiredSongFilter,
  resolveRequiredFilter,
  runRequiredDimensionQuery,
} from "./required-filter.js";

describe("buildRequiredSongFilter", () => {
  it("is null when nothing is required", () => {
    expect(buildRequiredSongFilter([], [])).toBeNull();
  });

  it("instruments-only -> GIN containment inside a song EXISTS over t0", () => {
    expect(buildRequiredSongFilter(["guitar", "drums"], [])).toEqual({
      sql: 'EXISTS (SELECT 1 FROM "chart" c WHERE c.song_id = t0.id AND c.instrument_keys @> ARRAY[$1, $2]::text[])',
      params: ["guitar", "drums"],
    });
  });

  it("authors-only -> primary-author membership (ANY)", () => {
    expect(buildRequiredSongFilter([], ["aut_1", "aut_2"])).toEqual({
      sql: 'EXISTS (SELECT 1 FROM "chart" c WHERE c.song_id = t0.id AND c.primary_author_id = ANY(ARRAY[$1, $2]::text[]))',
      params: ["aut_1", "aut_2"],
    });
  });

  it("both -> same-chart AND of instruments + primary author", () => {
    expect(buildRequiredSongFilter(["guitar"], ["aut_1"])).toEqual({
      sql: 'EXISTS (SELECT 1 FROM "chart" c WHERE c.song_id = t0.id AND c.instrument_keys @> ARRAY[$1]::text[] AND c.primary_author_id = ANY(ARRAY[$2]::text[]))',
      params: ["guitar", "aut_1"],
    });
  });

  it("difficulty pairs -> per-instrument instrument_difficulty_keys containment (AND)", () => {
    expect(
      buildRequiredSongFilter(["guitar"], [], ["guitar:hard", "guitar:expert"]),
    ).toEqual({
      sql: 'EXISTS (SELECT 1 FROM "chart" c WHERE c.song_id = t0.id AND c.instrument_keys @> ARRAY[$1]::text[] AND c.instrument_difficulty_keys @> ARRAY[$2, $3]::text[])',
      params: ["guitar", "guitar:hard", "guitar:expert"],
    });
  });

  it("difficulty pairs alone still build a filter (no instruments/authors)", () => {
    expect(buildRequiredSongFilter([], [], ["guitar:hard"])).toEqual({
      sql: 'EXISTS (SELECT 1 FROM "chart" c WHERE c.song_id = t0.id AND c.instrument_difficulty_keys @> ARRAY[$1]::text[])',
      params: ["guitar:hard"],
    });
  });

  it("resolveRequiredFilter is the same builder", () => {
    expect(resolveRequiredFilter(["guitar"], [])).toEqual(
      buildRequiredSongFilter(["guitar"], []),
    );
  });
});

describe("andFragments", () => {
  it("is null when every fragment is null", () => {
    expect(andFragments(null, null)).toBeNull();
  });

  it("passes a lone fragment through (wrapped in parens)", () => {
    expect(andFragments({ sql: "a = $1", params: [1] }, null)).toEqual({
      sql: "(a = $1)",
      params: [1],
    });
  });

  it("renumbers $n placeholders so combined params line up", () => {
    expect(
      andFragments(
        { sql: "a = $1", params: ["x"] },
        { sql: "b = $1 AND c = $2", params: ["y", "z"] },
      ),
    ).toEqual({
      sql: "(a = $1) AND (b = $2 AND c = $3)",
      params: ["x", "y", "z"],
    });
  });
});

describe("runRequiredDimensionQuery", () => {
  // A fake single-client source that records every query + arg set and returns canned rows.
  const fakeSource = (rows: Array<Record<string, unknown>>, total: number) => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const release = vi.fn();
    const query = vi.fn((sql: string, params: unknown[]) => {
      calls.push({ sql, params });
      return Promise.resolve(
        /count\(\*\)/i.test(sql) ? { rows: [{ n: total }] } : { rows },
      );
    });
    const source = {
      client: vi.fn(() => Promise.resolve({ query, release })),
    } as unknown as IProteusSession;
    return { source, calls, release };
  };

  it("builds a JOIN+GROUP with same-chart conds, computed counts + LIMIT/OFFSET; releases the client", async () => {
    const { source, calls, release } = fakeSource([{ id: "g1", name: "Rock" }], 42);
    const { rows, total } = await runRequiredDimensionQuery(source, {
      table: "genre",
      songFk: "genre_id",
      columns: ["art_url"],
      counts: { song_count: "COUNT(DISTINCT s.id)", chart_count: "COUNT(DISTINCT c.id)" },
      orderBy: "song_count DESC, d.id ASC",
      requiredInstruments: ["guitar"],
      requiredAuthors: [],
      requiredDifficulties: [],
      page: 2,
      pageSize: 25,
    });

    expect(total).toBe(42);
    expect(rows).toEqual([{ id: "g1", name: "Rock" }]);
    expect(release).toHaveBeenCalledOnce();

    const [main, count] = calls;
    expect(main.sql).toContain(
      'FROM "genre" d JOIN "song" s ON s.genre_id = d.id JOIN "chart" c ON c.song_id = s.id AND (c.instrument_keys @> ARRAY[$1]::text[])',
    );
    expect(main.sql).toContain("d.id AS id, d.name AS name, d.art_url AS art_url");
    expect(main.sql).toContain("COUNT(DISTINCT s.id) AS song_count");
    expect(main.sql).toContain("GROUP BY d.id ORDER BY song_count DESC, d.id ASC");
    expect(main.sql).toContain("LIMIT $2 OFFSET $3");
    expect(main.params).toEqual(["guitar", 25, 25]); // page 2 * 25 = offset 25

    // The total query reuses only the WHERE params (no LIMIT/OFFSET).
    expect(count.sql).toMatch(/COUNT\(\*\)/i);
    expect(count.params).toEqual(["guitar"]);
  });

  it("adds a name ILIKE and a song-level scope to the shared WHERE", async () => {
    const { source, calls } = fakeSource([], 0);
    await runRequiredDimensionQuery(source, {
      table: "artist",
      songFk: "artist_id",
      columns: [],
      counts: { song_count: "COUNT(DISTINCT s.id)" },
      orderBy: "song_count DESC, d.id ASC",
      nameSearch: "green",
      scope: { column: "genre_id", value: "gnr_1", on: "s" },
      requiredInstruments: [],
      requiredAuthors: ["aut_1"],
      requiredDifficulties: [],
      page: 1,
      pageSize: 10,
    });

    const [main] = calls;
    expect(main.sql).toContain("c.primary_author_id = ANY(ARRAY[$1]::text[])");
    expect(main.sql).toContain("WHERE s.genre_id = $2 AND d.name ILIKE $3");
    expect(main.params.slice(0, 3)).toEqual(["aut_1", "gnr_1", "%green%"]);
  });

  it("threads difficulty pairs into the same-chart conds and keeps the count params aligned", async () => {
    const { source, calls } = fakeSource([{ id: "g1", name: "Rock" }], 7);
    await runRequiredDimensionQuery(source, {
      table: "genre",
      songFk: "genre_id",
      columns: [],
      counts: { song_count: "COUNT(DISTINCT s.id)" },
      orderBy: "song_count DESC, d.id ASC",
      requiredInstruments: ["guitar"],
      requiredAuthors: [],
      requiredDifficulties: ["guitar:hard", "guitar:expert"],
      page: 1,
      pageSize: 10,
    });

    const [main, count] = calls;
    // instrument keys ($1) then the difficulty pairs ($2,$3), both inside the same-chart JOIN cond.
    expect(main.sql).toContain(
      "c.instrument_keys @> ARRAY[$1]::text[] AND c.instrument_difficulty_keys @> ARRAY[$2, $3]::text[]",
    );
    // The pairs sit in the shared WHERE (before the count/limit split), so the count query gets the
    // same params — a future reorder of the `ph` calls would misalign the count and fail here.
    expect(main.params.slice(0, 3)).toEqual(["guitar", "guitar:hard", "guitar:expert"]);
    expect(count.params).toEqual(["guitar", "guitar:hard", "guitar:expert"]);
  });
});
