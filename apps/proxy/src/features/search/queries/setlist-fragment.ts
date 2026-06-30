import type { SearchRequest } from "@fretwork/contract";
import type { SqlFrag } from "./sql-fragment.js";

/**
 * Song-level setlist membership filter. Each entry matches songs in that setlist
 * (optionally narrowed to membership roles — official/dlcPack/…); multiple
 * entries are OR'd (a song in ANY listed setlist). EXISTS over SetlistSong on the
 * Song (`t0`). Role keys resolve to ids via the lookup; an all-unknown role set
 * matches nothing. Returns null when no setlist filter is set.
 */
export const buildSetlistFragment = (
  req: SearchRequest,
  roleKeyToId: Map<string, string>,
): SqlFrag | null => {
  if (!req.setlists?.length) return null;

  const params: unknown[] = [];
  const ph = (value: unknown): string => {
    params.push(value);
    return `$${params.length}`;
  };

  const ors = req.setlists.map((filter) => {
    const conds = [`ss.setlist_id = ${ph(filter.id)}`];
    if (filter.roles?.length) {
      const ids = filter.roles
        .map((role) => roleKeyToId.get(role))
        .filter((id): id is string => id != null);
      conds.push(ids.length ? `ss.role_id IN (${ids.map(ph).join(", ")})` : "false");
    }
    return `EXISTS (SELECT 1 FROM "SetlistSong" ss WHERE ss.song_id = t0.id AND ${conds.join(" AND ")})`;
  });

  return { sql: ors.length > 1 ? `(${ors.join(" OR ")})` : ors[0], params };
};
