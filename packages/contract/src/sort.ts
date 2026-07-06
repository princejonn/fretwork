import { z } from "zod";

export const SORT_DIRECTIONS = ["asc", "desc"] as const;
export type SortDirection = (typeof SORT_DIRECTIONS)[number];

/** One sort key. A request's sort is an ordered list of these — first term is most primary
 *  (`ORDER BY term0, term1, …`). */
export interface SortTerm {
  field: string;
  dir: SortDirection;
}

const termObjectSchema = z.object({
  field: z.string(),
  dir: z.enum(SORT_DIRECTIONS).default("asc"),
});

/** Parse the `field:dir,field2:dir2` sort string into ordered terms. Tolerant: a missing/invalid
 *  direction falls back to "asc"; blank terms are skipped. Field validity is enforced per-endpoint
 *  (by {@link makeSortSchema}), not here. */
export const parseSortString = (raw: string): SortTerm[] => {
  const terms: SortTerm[] = [];
  for (const part of raw.split(",")) {
    const token = part.trim();
    if (!token) continue;
    const [field, dir] = token.split(":");
    const name = field?.trim();
    if (!name) continue;
    terms.push({ field: name, dir: dir?.trim() === "desc" ? "desc" : "asc" });
  }
  return terms;
};

/** Serialize ordered terms back to the `field:dir,…` string (the URL / query form). */
export const serializeSortTerms = (terms: SortTerm[]): string =>
  terms.map((term) => `${term.field}:${term.dir}`).join(",");

/**
 * A tolerant `sort` schema for a request. Accepts either the `field:dir,…` string (browse GET query)
 * or an array of `{field,dir}` (search POST body), keeps only the `allowed` fields, drops duplicates
 * (first wins), and falls back to `fallback` when nothing valid remains. Order = priority. A stale or
 * unknown field is silently dropped rather than 400-ing the whole request.
 */
export const makeSortSchema = (allowed: readonly string[], fallback: SortTerm[]) => {
  const allowedSet = new Set(allowed);
  return z
    .union([z.string(), z.array(termObjectSchema)])
    .optional()
    .transform((value): SortTerm[] => {
      const raw = typeof value === "string" ? parseSortString(value) : (value ?? []);
      const seen = new Set<string>();
      const out: SortTerm[] = [];
      for (const term of raw) {
        if (!allowedSet.has(term.field) || seen.has(term.field)) continue;
        seen.add(term.field);
        out.push({ field: term.field, dir: term.dir });
      }
      return out.length ? out : fallback;
    });
};
