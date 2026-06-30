import type { SearchRequest } from "@fretwork/contract";
import { ClientError } from "@lindorm/errors";

// SORT_FIELDS that map directly to a Song column, sortable today. The rest
// (album/genre/charter/length/avgNps/maxNps/modifiedTime) order by values that
// live on related/child tables — deferred until they're denormalized onto Song.
const SONG_SORT_COLUMNS: Record<string, string> = {
  name: "name",
  artist: "artistCredit",
  year: "year",
};

/**
 * The queryBuilder orderBy for a search. Defaults to relevance (chartCount DESC)
 * when no sort is given. A recognized-but-unbacked sort field is rejected with a
 * 400 rather than silently ignored.
 */
export const resolveSongOrder = (req: SearchRequest): Record<string, "ASC" | "DESC"> => {
  if (!req.sort) return { chartCount: "DESC" };
  const column = SONG_SORT_COLUMNS[req.sort.field];
  if (!column)
    throw new ClientError(`Sort by "${req.sort.field}" is not yet supported`, {
      code: "unsupported_sort",
      data: { field: req.sort.field },
    });
  return { [column]: req.sort.dir === "asc" ? "ASC" : "DESC" };
};

/**
 * Reject filters the search accepts in its schema but can't yet honor (no backing
 * data), so they fail loudly instead of being silently dropped. Both land when
 * their ingestion does (per-difficulty noteCounts; setlist membership).
 */
export const assertSupportedFilters = (req: SearchRequest): void => {
  if (req.difficulties)
    throw new ClientError("Filtering by difficulties is not yet supported", {
      code: "unsupported_filter",
      data: { filter: "difficulties" },
    });
  if (req.setlists?.length)
    throw new ClientError("Filtering by setlists is not yet supported", {
      code: "unsupported_filter",
      data: { filter: "setlists" },
    });
};
