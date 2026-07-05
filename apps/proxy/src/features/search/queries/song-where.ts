import { textFilterSchema, type SearchRequest } from "@fretwork/contract";
import type { z } from "zod";

type TextFilter = z.infer<typeof textFilterSchema>;

/** A loose proteus predicate (queryBuilder `.where` arg). */
export type WherePredicate = Record<string, unknown>;

// Song columns a text filter group targets. album/genre/author live on related
// tables (chart-level / joined) and are handled separately, not here.
const SONG_TEXT_COLUMNS: Partial<
  Record<keyof NonNullable<SearchRequest["text"]>, string>
> = {
  name: "name",
  artist: "artistCredit",
  year: "year",
};

/** One text filter -> a predicate condition (fuzzy=ILIKE substring, else exact), negatable. */
const textCondition = (column: string, filter: TextFilter): WherePredicate => {
  const cond: WherePredicate =
    filter.match === "fuzzy"
      ? { [column]: { $ilike: `%${filter.value}%` } }
      : { [column]: filter.value };
  return filter.negate ? { $not: cond } : cond;
};

/**
 * Song-level WHERE predicate from the search request: the direct-column text
 * filters (name/artist/year) AND'd together, plus the free-text `query` as a
 * case-insensitive substring across name + artist. Returns `{}` when nothing
 * constrains the songs. Chart-level + related-table filters are layered on
 * separately (EXISTS) by the caller.
 */
export const buildSongWhere = (req: SearchRequest): WherePredicate => {
  // Always exclude orphan songs (0 charts — left by upstream chart moves/deletions).
  const and: WherePredicate[] = [{ chartCount: { $gt: 0 } }];

  for (const [key, column] of Object.entries(SONG_TEXT_COLUMNS)) {
    const filters = req.text?.[key as keyof NonNullable<SearchRequest["text"]>];
    if (filters) for (const f of filters) and.push(textCondition(column, f));
  }

  if (req.query) {
    const like = `%${req.query}%`;
    and.push({ $or: [{ name: { $ilike: like } }, { artistCredit: { $ilike: like } }] });
  }

  return and.length ? { $and: and } : {};
};
