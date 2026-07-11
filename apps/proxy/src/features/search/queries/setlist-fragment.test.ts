import { searchRequestSchema } from "@fretwork/contract";
import { describe, expect, it } from "vitest";
import { buildSetlistFragment, type SetlistNode } from "./setlist-fragment.js";

const req = (over: Record<string, unknown>) => searchRequestSchema.parse(over);
const roleKeyToId = new Map([
  ["official", "rol_o"],
  ["store", "rol_s"],
]);

// parent stl_p → children official(stl_o) + store(stl_s); standalone leaf stl_leaf
const nodes = new Map<string, SetlistNode>([
  ["stl_p", { id: "stl_p", parentId: null, roleId: null }],
  ["stl_o", { id: "stl_o", parentId: "stl_p", roleId: "rol_o" }],
  ["stl_s", { id: "stl_s", parentId: "stl_p", roleId: "rol_s" }],
  ["stl_leaf", { id: "stl_leaf", parentId: null, roleId: "rol_t" }],
]);
const children = new Map([["stl_p", [nodes.get("stl_o")!, nodes.get("stl_s")!]]]);
const build = (over: Record<string, unknown>) =>
  buildSetlistFragment(req(over), nodes, children, roleKeyToId);

describe("buildSetlistFragment", () => {
  it("is null when no setlists filter is set", () => {
    expect(build({ query: "x" })).toBeNull();
  });

  it("a parent expands to all its children", () => {
    expect(build({ setlists: [{ id: "stl_p" }] })).toEqual({
      sql: 'EXISTS (SELECT 1 FROM "setlist_song" ss WHERE ss.song_id = t0.id AND ss.setlist_id IN ($1, $2))',
      params: ["stl_o", "stl_s"],
    });
  });

  it("a leaf/child matches just itself", () => {
    expect(build({ setlists: [{ id: "stl_leaf" }] })?.params).toEqual(["stl_leaf"]);
    expect(build({ setlists: [{ id: "stl_o" }] })?.params).toEqual(["stl_o"]);
  });

  it("roles narrow a parent's children to matching role ids", () => {
    expect(build({ setlists: [{ id: "stl_p", roles: ["official"] }] })?.params).toEqual([
      "stl_o",
    ]);
  });

  it("unknown setlist id -> false", () => {
    expect(build({ setlists: [{ id: "nope" }] })?.sql).toBe("false");
  });

  it("multiple setlists are OR'd", () => {
    expect(build({ setlists: [{ id: "stl_leaf" }, { id: "stl_o" }] })?.sql).toContain(
      ") OR EXISTS (",
    );
  });
});
