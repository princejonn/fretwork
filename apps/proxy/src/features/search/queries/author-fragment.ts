import type { SearchRequest } from "@fretwork/contract";
import type { SqlFrag } from "./sql-fragment.js";

/**
 * Author filter — a song matches when one of its charts is credited to any of the selected author ids
 * (OR). An EXISTS over the Song (`t0`) via the chart credits; returns null when no authors are set.
 * Params are 1-based; proteus re-bases them.
 */
export const buildAuthorFragment = (req: SearchRequest): SqlFrag | null => {
  if (!req.authorIds?.length) return null;
  const placeholders = req.authorIds.map((_, i) => `$${i + 1}`).join(", ");
  return {
    sql:
      `EXISTS (SELECT 1 FROM "chart" c` +
      ` JOIN "chart_author" ca ON ca.chart_id = c.id` +
      ` WHERE c.song_id = t0.id AND ca.author_id IN (${placeholders}))`,
    params: [...req.authorIds],
  };
};
