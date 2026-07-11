import { searchRequestSchema } from "@fretwork/contract";
import { describe, expect, it } from "vitest";
import { buildAuthorFragment } from "./author-fragment.js";

const req = (over: Record<string, unknown>) => searchRequestSchema.parse(over);

describe("buildAuthorFragment", () => {
  it("is null when no authors are selected", () => {
    expect(buildAuthorFragment(req({ query: "x" }))).toBeNull();
    expect(buildAuthorFragment(req({ authorIds: [] }))).toBeNull();
  });

  it("a song matches when a chart is credited to any of the author ids (EXISTS, OR via IN)", () => {
    const frag = buildAuthorFragment(req({ authorIds: ["aut_1", "aut_2"] }));
    expect(frag?.params).toEqual(["aut_1", "aut_2"]);
    expect(frag?.sql).toBe(
      'EXISTS (SELECT 1 FROM "chart" c' +
        ' JOIN "chart_author" ca ON ca.chart_id = c.id' +
        " WHERE c.song_id = t0.id AND ca.author_id IN ($1, $2))",
    );
  });
});
