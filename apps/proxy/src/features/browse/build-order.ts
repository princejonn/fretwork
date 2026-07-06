import type { SortTerm } from "@fretwork/contract";

export type OrderDirection = "ASC" | "DESC";

/**
 * Turn an ordered list of sort terms into a proteus `order` object. Key insertion order IS the SQL
 * `ORDER BY` order (proteus iterates `Object.entries`), so the first term is most primary. A stable
 * `tiebreak` column (default `id`) is appended so equal-keyed rows keep a fixed order across offset
 * pages — unless the caller already sorts by it.
 */
export const buildOrder = (
  terms: SortTerm[],
  tiebreak = "id",
): Record<string, OrderDirection> => {
  const order: Record<string, OrderDirection> = {};
  for (const term of terms) {
    order[term.field] = term.dir === "asc" ? "ASC" : "DESC";
  }
  if (!(tiebreak in order)) order[tiebreak] = "ASC";
  return order;
};
