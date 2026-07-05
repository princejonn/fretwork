import type { SearchRequest } from "@fretwork/contract";
import { ClientError } from "@lindorm/errors";

// SORT_FIELDS → the Song property they order by. `year` uses the numeric `yearNum`
// (not the free-text `year`, which would misorder lexicographically); `modifiedTime`
// uses the denormalized `lastModifiedAt` (max over the song's charts). Related-name
// sorts (album/genre/author) and per-chart sorts (length/avgNps/maxNps) are omitted
// from the contract — they're ill-defined at the song level.
const SONG_SORT_COLUMNS: Record<string, string> = {
  name: "name",
  artist: "artistCredit",
  year: "yearNum",
  modifiedTime: "lastModifiedAt",
  popularity: "popularity",
};

/**
 * The queryBuilder orderBy for a search. Defaults to relevance (chartCount DESC)
 * when no sort is given. A recognized-but-unbacked sort field is rejected with a
 * 400 rather than silently ignored.
 */
export const resolveSongOrder = (req: SearchRequest): Record<string, "ASC" | "DESC"> => {
  // A stable `id` tiebreaker on every sort so equal-keyed rows keep a fixed order
  // across offset pages (otherwise they can shift → duplicates/omissions).
  if (!req.sort) return { chartCount: "DESC", id: "ASC" };
  const column = SONG_SORT_COLUMNS[req.sort.field];
  if (!column)
    throw new ClientError(`Sort by "${req.sort.field}" is not yet supported`, {
      code: "unsupported_sort",
      data: { field: req.sort.field },
    });
  return { [column]: req.sort.dir === "asc" ? "ASC" : "DESC", id: "ASC" };
};
