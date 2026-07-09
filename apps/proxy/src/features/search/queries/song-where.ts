import type { SearchRequest } from "@fretwork/contract";

/** A loose proteus predicate (queryBuilder `.where` arg). */
export type WherePredicate = Record<string, unknown>;

/**
 * Song-level WHERE predicate from the search request: exclude orphan songs (0 charts), the free-text
 * `query` (case-insensitive substring across name + artist), and the id filters on the direct Song FK
 * columns — artist / album / genre (OR within each field, AND across). Author (chart credits) + source
 * (chart-level) are layered on separately (EXISTS / chart fragment) by the caller.
 */
export const buildSongWhere = (
  req: SearchRequest,
  opts?: { skipQuery?: boolean },
): WherePredicate => {
  // Always exclude orphan songs (0 charts — left by upstream chart moves/deletions).
  const and: WherePredicate[] = [{ chartCount: { $gt: 0 } }];

  // Plain substring query match. In relevance mode the caller instead handles the query with a fuzzy
  // raw fragment (`textMatchWhere`) + relevance ranking, so it's skipped here.
  if (req.query && !opts?.skipQuery) {
    const like = `%${req.query}%`;
    and.push({ $or: [{ name: { $ilike: like } }, { artistCredit: { $ilike: like } }] });
  }
  if (req.artistIds?.length) and.push({ artistId: { $in: req.artistIds } });
  if (req.albumIds?.length) and.push({ albumId: { $in: req.albumIds } });
  if (req.genreIds?.length) and.push({ genreId: { $in: req.genreIds } });

  return { $and: and };
};
