import type { SqlFrag } from "../features/search/queries/sql-fragment.js";
import { escapeLike } from "./escape-like.js";

/**
 * A relevance ORDER BY fragment for name search: rank the (table-qualified) columns by match quality —
 * exact → prefix → contains → fuzzy (trigram) — with earlier columns ranking above later ones (so a
 * song-name match beats an artist-name match). Ties break by trigram similarity (closest first), then
 * the caller's `tail` (e.g. a popularity column + a stable id). 1-based `$n` params (proteus re-bases).
 * Columns are caller-supplied constants, never user input.
 */
export const relevanceOrder = (
  columns: string[],
  query: string,
  tail: string,
): SqlFrag => {
  const q = query.trim();
  const lower = q.toLowerCase();
  const params: unknown[] = [];
  const ph = (value: unknown): string => {
    params.push(value);
    return `$${params.length}`;
  };

  const exact = ph(lower);
  const prefix = ph(`${escapeLike(lower)}%`);
  const contains = ph(`%${escapeLike(lower)}%`);
  const fuzzy = ph(q);

  // Each column contributes three tiers (exact/prefix/contains); the first column's tiers rank above
  // the next's, so `columns: [name, artist]` puts every name match ahead of any artist-only match.
  const whens = columns.flatMap((col, i) => {
    const base = i * 3;
    return [
      `WHEN lower(${col}) = ${exact} THEN ${base}`,
      `WHEN lower(${col}) LIKE ${prefix} THEN ${base + 1}`,
      `WHEN lower(${col}) LIKE ${contains} THEN ${base + 2}`,
    ];
  });
  const tier = `CASE ${whens.join(" ")} ELSE ${columns.length * 3} END`;
  const sims = columns.map((col) => `similarity(${col}, ${fuzzy})`);
  const best = sims.length > 1 ? `GREATEST(${sims.join(", ")})` : sims[0];

  return { sql: `${tier} ASC, ${best} DESC, ${tail}`, params };
};
