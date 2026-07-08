import { parseSortString, serializeSortTerms, type SortTerm } from "@fretwork/contract";

export { parseSortString, serializeSortTerms, type SortTerm };

/**
 * Apply one click on a sort field, per the tri-state + promote rule:
 *   not active → add as **asc** at the front (most primary)
 *   active asc → flip to **desc**, moved to the front
 *   active desc → **removed**
 * Every click promotes the field to rank 1 ("latest clicked becomes most primary").
 */
export const cycleSortTerms = (terms: SortTerm[], field: string): SortTerm[] => {
  const existing = terms.find((term) => term.field === field);
  const rest = terms.filter((term) => term.field !== field);

  if (!existing) return [{ field, dir: "asc" }, ...rest];
  if (existing.dir === "asc") return [{ field, dir: "desc" }, ...rest];
  return rest;
};
