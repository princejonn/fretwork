import { z } from "zod";
import { flagFilterSchema } from "./flags.js";
import { ISSUE_SEVERITIES } from "./issues.js";
import { makeSortSchema } from "./sort.js";

/**
 * Fields a search can be ordered by; null/omitted = relevance (chart count).
 * Song-level sorts only: `name`, `artist`, `year` (numeric), `modifiedTime`
 * (the song's newest chart), and `popularity` (subscription count). Per-chart
 * values (length/avgNps/maxNps) and related-name sorts (album/genre/author) are
 * intentionally omitted — they're ill-defined when the result unit is a song.
 */
export const SORT_FIELDS = [
  "name",
  "artist",
  "year",
  "modifiedTime",
  "popularity",
] as const;

export type SortField = (typeof SORT_FIELDS)[number];

/** The search sort: an ordered list of `{field,dir}` (first = most primary). Empty = relevance
 *  (chart count), resolved server-side. Accepts the `field:dir,…` string too, for symmetry with the
 *  browse endpoints. */
export const searchSortSchema = makeSortSchema(SORT_FIELDS, []);

/** One text predicate: substring (fuzzy) or whole-field (exact); negate = exclude. */
export const textFilterSchema = z.object({
  value: z.string().min(1),
  match: z.enum(["exact", "fuzzy"]).default("fuzzy"),
  negate: z.boolean().default(false),
});

/** Multi-value enum filter — values are config keys from /config/*. */
export const enumFilterSchema = z.object({
  values: z.array(z.string().min(1)).min(1),
  mode: z.enum(["any", "all"]).default("any"),
});

/** Inclusive numeric range; a null end is open. */
export const numberRangeSchema = z.object({
  min: z.number().nullish(),
  max: z.number().nullish(),
});

/** ISO-8601 datetime range. */
export const dateRangeSchema = z.object({
  after: z.iso.datetime().nullish(),
  before: z.iso.datetime().nullish(),
});

/** Song-level setlist membership filter; `roles` (config keys) narrows by role. */
export const setlistFilterSchema = z.object({
  id: z.string().min(1),
  roles: z.array(z.string().min(1)).optional(),
});

/**
 * The unified `POST /search` request. All fields optional (omitted = no
 * constraint). Arrays mean OR within a field; across fields AND. camelCase —
 * pylon transforms the snake_case wire on the way in.
 */
export const searchRequestSchema = z.object({
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(200).default(25),
  sort: searchSortSchema,

  query: z.string().min(1).optional(),

  // Entity filters by id (from the /suggest typeahead) — OR within a field, AND across. artist/album/
  // genre are direct Song FK columns; author is via the chart credits. Free-text name/artist search is
  // the top-level `query`.
  artistIds: z.array(z.string().min(1)).optional(),
  albumIds: z.array(z.string().min(1)).optional(),
  genreIds: z.array(z.string().min(1)).optional(),
  authorIds: z.array(z.string().min(1)).optional(),

  instruments: enumFilterSchema.optional(),
  difficulties: enumFilterSchema.optional(),
  drumType: z.array(z.string().min(1)).optional(),
  drumsReviewed: z.boolean().nullish(),

  lengthSec: numberRangeSchema.optional(),
  year: numberRangeSchema.optional(),
  avgNps: numberRangeSchema.optional(),
  maxNps: numberRangeSchema.optional(),

  modified: dateRangeSchema.optional(),

  flags: flagFilterSchema.optional(),

  // Chart problems: exclude charts that have ANY problem at these severities — "No errors / warnings
  // / info" (people want charts WITHOUT problems, not charts with a specific bug). All three ⇒ clean
  // charts only. Empty/omitted keeps everything. Maps to a `NOT` over the denormalized `issue_codes`.
  excludeSeverities: z.array(z.enum(ISSUE_SEVERITIES)).optional(),

  md5: z.array(z.string().min(1)).optional(),
  chartHash: z.array(z.string().min(1)).optional(),
  // Chart pack/source names (from /suggest — the id IS the name); a chart matches if its `source` is
  // one of them (OR).
  sources: z.array(z.string().min(1)).optional(),
  setlists: z.array(setlistFilterSchema).optional(),
});

export type SearchRequest = z.infer<typeof searchRequestSchema>;

/**
 * The body for a dimension search — `POST /v1/search/{artists,albums,genres,setlists}`. A POST like the
 * song search (so it can grow richer later), but for now just the free-text `query` + paging. Results
 * are relevance-ranked by name (exact → prefix → contains → fuzzy). **Pure** — no settings/required
 * filter (that's browse-only); search always shows every match.
 */
export const dimensionSearchRequestSchema = z.object({
  query: z.string().trim().min(1).max(100),
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(200).default(20),
});

export type DimensionSearchRequest = z.infer<typeof dimensionSearchRequestSchema>;
