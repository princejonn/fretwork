import { textFilterSchema, type SearchRequest } from "@fretwork/contract";
import type { z } from "zod";
import type { SqlFrag } from "./sql-fragment.js";

type TextFilter = z.infer<typeof textFilterSchema>;

/**
 * Song-level text filters whose values live on a related table — album/genre
 * (Song's FK) and charter (via the chart credits). Each becomes an EXISTS over
 * the Song (`t0`); negate -> NOT EXISTS. Returns null when none are set.
 */
export const buildRelatedTextFragment = (req: SearchRequest): SqlFrag | null => {
  const parts: string[] = [];
  const params: unknown[] = [];
  const nameCond = (column: string, filter: TextFilter): string => {
    if (filter.match === "fuzzy") {
      params.push(`%${filter.value}%`);
      return `${column} ILIKE $${params.length}`;
    }
    params.push(filter.value);
    return `${column} = $${params.length}`;
  };

  if (req.text?.album) {
    for (const f of req.text.album) {
      const e = `EXISTS (SELECT 1 FROM "Album" al WHERE al.id = t0.album_id AND ${nameCond("al.name", f)})`;
      parts.push(f.negate ? `NOT ${e}` : e);
    }
  }
  if (req.text?.genre) {
    for (const f of req.text.genre) {
      const e = `EXISTS (SELECT 1 FROM "Genre" g WHERE g.id = t0.genre_id AND ${nameCond("g.name", f)})`;
      parts.push(f.negate ? `NOT ${e}` : e);
    }
  }
  if (req.text?.charter) {
    for (const f of req.text.charter) {
      const e =
        `EXISTS (SELECT 1 FROM "Chart" c` +
        ` JOIN "ChartCharter" cc ON cc.chart_id = c.id` +
        ` JOIN "Charter" ch ON ch.id = cc.charter_id` +
        ` WHERE c.song_id = t0.id AND ${nameCond("ch.name", f)})`;
      parts.push(f.negate ? `NOT ${e}` : e);
    }
  }

  return parts.length ? { sql: parts.join(" AND "), params } : null;
};
