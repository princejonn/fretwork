import type { SqlFrag } from "../features/search/queries/sql-fragment.js";
import { escapeLike } from "./escape-like.js";

/**
 * A relevance-search WHERE fragment: any of the given (already table-qualified) columns matches the
 * query by case-insensitive substring OR trigram similarity (`%`, needs pg_trgm). The trigram arm
 * broadens the match so typos still surface (e.g. "metalica" → "Metallica"). 1-based `$n` params
 * (proteus re-bases them). Columns are caller-supplied constants, never user input.
 */
export const textMatchWhere = (columns: string[], query: string): SqlFrag => {
  const q = query.trim();
  const params: unknown[] = [];
  const ph = (value: unknown): string => {
    params.push(value);
    return `$${params.length}`;
  };

  const contains = ph(`%${escapeLike(q)}%`);
  const fuzzy = ph(q);
  const ors = columns.flatMap((col) => [`${col} ILIKE ${contains}`, `${col} % ${fuzzy}`]);
  return { sql: `(${ors.join(" OR ")})`, params };
};
