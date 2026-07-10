/** The opinionated-browse filter (settings-derived): `requiredInstruments` = config keys that must ALL
 *  be charted on ONE chart; `requiredAuthors` = author ids, a chart by ANY of them qualifies. Empty →
 *  omitted, so the request hits the proxy's cached unfiltered path. Search never takes these (it stays
 *  pure). */
export interface RequiredParams {
  requiredInstruments?: string[];
  requiredAuthors?: string[];
  /** `<instrument>:<tier>` pairs — required difficulty tiers scoped to their instrument (guitar:hard),
   *  so a chart qualifies only when it charts that tier ON that instrument. */
  requiredDifficulties?: string[];
}

/** Shared params for the browse list hooks. `search` = simple name filter; `sort` = ordered sort as
 *  the `field:dir,…` string (first term most primary); `page` = 1-based page (omitted when 1 — the
 *  server default); `pageSize` = items per page; `category` = scope a list to one category (setlists:
 *  e.g. "festival"); plus the {@link RequiredParams} opinionated filter. */
export interface BrowseListParams extends RequiredParams {
  search?: string;
  /** A–Z prefix filter (the letter bar) — `name ILIKE 'x%'`; mutually exclusive with `search`. */
  prefix?: string;
  sort?: string;
  page?: number;
  pageSize?: number;
  category?: string;
}

/** The required filter as CSV query params (omitted when empty). Shared by the top-level browse hooks
 *  (via {@link browseQuery}) and the detail sub-list hooks. */
export const requiredQuery = ({
  requiredInstruments,
  requiredAuthors,
  requiredDifficulties,
}: RequiredParams): Record<string, string> => {
  const query: Record<string, string> = {};
  if (requiredInstruments?.length)
    query.requiredInstruments = requiredInstruments.join(",");
  if (requiredAuthors?.length) query.requiredAuthors = requiredAuthors.join(",");
  if (requiredDifficulties?.length)
    query.requiredDifficulties = requiredDifficulties.join(",");
  return query;
};

/** Stable queryKey suffix for the required filter, so a settings change refetches (and an empty filter
 *  keys identically to an unset one). */
export const requiredKey = ({
  requiredInstruments,
  requiredAuthors,
  requiredDifficulties,
}: RequiredParams): [string | null, string | null, string | null] => [
  requiredInstruments?.length ? requiredInstruments.join(",") : null,
  requiredAuthors?.length ? requiredAuthors.join(",") : null,
  requiredDifficulties?.length ? requiredDifficulties.join(",") : null,
];

/** Conduit query for a browse list request — only includes the params that are set. */
export const browseQuery = (params: BrowseListParams) => {
  const { search, prefix, sort, page, pageSize, category } = params;
  const query: Record<string, string | number> = { ...requiredQuery(params) };
  if (search) query.search = search;
  if (prefix) query.prefix = prefix;
  if (sort) query.sort = sort;
  if (page && page > 1) query.page = page;
  if (pageSize) query.pageSize = pageSize;
  if (category) query.category = category;
  return Object.keys(query).length ? { query } : undefined;
};
