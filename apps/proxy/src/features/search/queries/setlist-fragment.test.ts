import { searchRequestSchema } from "@fretwork/contract";
import { describe, expect, it } from "vitest";
import { buildSetlistFragment } from "./setlist-fragment.js";

const req = (over: Record<string, unknown>) => searchRequestSchema.parse(over);
const roles = new Map([
  ["official", "rol_o"],
  ["dlcPack", "rol_d"],
]);

describe("buildSetlistFragment", () => {
  it("is null when no setlists filter is set", () => {
    expect(buildSetlistFragment(req({ query: "x" }), roles)).toBeNull();
  });

  it("single setlist -> EXISTS over SetlistSong on the song (t0)", () => {
    expect(buildSetlistFragment(req({ setlists: [{ id: "stl_1" }] }), roles)).toEqual({
      sql: 'EXISTS (SELECT 1 FROM "SetlistSong" ss WHERE ss.song_id = t0.id AND ss.setlist_id = $1)',
      params: ["stl_1"],
    });
  });

  it("roles narrow membership by resolved role ids", () => {
    expect(
      buildSetlistFragment(
        req({ setlists: [{ id: "stl_1", roles: ["official"] }] }),
        roles,
      ),
    ).toEqual({
      sql: 'EXISTS (SELECT 1 FROM "SetlistSong" ss WHERE ss.song_id = t0.id AND ss.setlist_id = $1 AND ss.role_id IN ($2))',
      params: ["stl_1", "rol_o"],
    });
  });

  it("all-unknown roles -> false (no match)", () => {
    const frag = buildSetlistFragment(
      req({ setlists: [{ id: "stl_1", roles: ["nope"] }] }),
      roles,
    );
    expect(frag?.sql).toContain("false");
  });

  it("multiple setlists are OR'd", () => {
    const frag = buildSetlistFragment(
      req({ setlists: [{ id: "stl_1" }, { id: "stl_2" }] }),
      roles,
    );
    expect(frag?.sql).toContain(") OR EXISTS (");
    expect(frag?.params).toEqual(["stl_1", "stl_2"]);
  });
});
