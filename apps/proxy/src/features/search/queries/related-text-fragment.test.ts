import { searchRequestSchema } from "@fretwork/contract";
import { describe, expect, it } from "vitest";
import { buildRelatedTextFragment } from "./related-text-fragment.js";

const req = (over: Record<string, unknown>) => searchRequestSchema.parse(over);

describe("buildRelatedTextFragment", () => {
  it("is null when no album/genre/charter text filter is set", () => {
    expect(
      buildRelatedTextFragment(req({ text: { name: [{ value: "x" }] } })),
    ).toBeNull();
  });

  it("album fuzzy -> EXISTS over Album with ILIKE", () => {
    expect(
      buildRelatedTextFragment(req({ text: { album: [{ value: "puppets" }] } })),
    ).toEqual({
      sql: 'EXISTS (SELECT 1 FROM "Album" al WHERE al.id = t0.album_id AND al.name ILIKE $1)',
      params: ["%puppets%"],
    });
  });

  it("genre exact -> EXISTS over Genre with equality", () => {
    expect(
      buildRelatedTextFragment(
        req({ text: { genre: [{ value: "Power Metal", match: "exact" }] } }),
      ),
    ).toEqual({
      sql: 'EXISTS (SELECT 1 FROM "Genre" g WHERE g.id = t0.genre_id AND g.name = $1)',
      params: ["Power Metal"],
    });
  });

  it("charter -> EXISTS joining ChartCharter + Charter", () => {
    const frag = buildRelatedTextFragment(
      req({ text: { charter: [{ value: "harmonix" }] } }),
    );
    expect(frag?.params).toEqual(["%harmonix%"]);
    expect(frag?.sql).toContain('FROM "Chart" c');
    expect(frag?.sql).toContain('JOIN "ChartCharter" cc');
    expect(frag?.sql).toContain('JOIN "Charter" ch');
    expect(frag?.sql).toContain("c.song_id = t0.id AND ch.name ILIKE $1");
  });

  it("negate -> NOT EXISTS", () => {
    expect(
      buildRelatedTextFragment(
        req({ text: { album: [{ value: "live", negate: true }] } }),
      ),
    ).toEqual({
      sql: 'NOT EXISTS (SELECT 1 FROM "Album" al WHERE al.id = t0.album_id AND al.name ILIKE $1)',
      params: ["%live%"],
    });
  });

  it("ANDs album + genre with sequential params", () => {
    const frag = buildRelatedTextFragment(
      req({
        text: { album: [{ value: "a" }], genre: [{ value: "Rock", match: "exact" }] },
      }),
    );
    expect(frag?.params).toEqual(["%a%", "Rock"]);
    expect(frag?.sql).toContain("al.name ILIKE $1");
    expect(frag?.sql).toContain("g.name = $2");
    expect(frag?.sql).toContain(") AND EXISTS (");
  });
});
