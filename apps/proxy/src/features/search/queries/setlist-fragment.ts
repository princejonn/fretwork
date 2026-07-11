import type { SearchRequest } from "@fretwork/contract";
import type { SqlFrag } from "./sql-fragment.js";

export type SetlistNode = { id: string; parentId: string | null; roleId: string | null };

/**
 * Song-level setlist membership filter over the two-level tree. A filter `id` is
 * a parent (a game/collection) → match any of its child setlists, or a leaf/child
 * → match just it. Optional `roles` narrow a parent's children by role. A song
 * matches if it has a SetlistSong (with a resolved song) in one of the targeted
 * setlists. Multiple entries are OR'd. EXISTS over SetlistSong on the Song (`t0`).
 */
export const buildSetlistFragment = (
  req: SearchRequest,
  nodes: Map<string, SetlistNode>,
  childrenByParent: Map<string, SetlistNode[]>,
  roleKeyToId: Map<string, string>,
): SqlFrag | null => {
  if (!req.setlists?.length) return null;

  const params: unknown[] = [];
  const ph = (value: unknown): string => {
    params.push(value);
    return `$${params.length}`;
  };

  const ors = req.setlists.map((filter) => {
    const node = nodes.get(filter.id);
    if (!node) return "false";

    const kids = childrenByParent.get(filter.id) ?? [];
    let targets = kids.length ? kids : [node]; // parent -> children, else the leaf

    if (filter.roles?.length) {
      const ids = new Set(
        filter.roles
          .map((role) => roleKeyToId.get(role))
          .filter((id): id is string => id != null),
      );
      targets = targets.filter((t) => t.roleId && ids.has(t.roleId));
    }
    if (!targets.length) return "false";

    const inList = targets.map((t) => ph(t.id)).join(", ");
    return `EXISTS (SELECT 1 FROM "setlist_song" ss WHERE ss.song_id = t0.id AND ss.setlist_id IN (${inList}))`;
  });

  return { sql: ors.length > 1 ? `(${ors.join(" OR ")})` : ors[0], params };
};
