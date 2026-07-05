/** Shared params for the browse list hooks. `search` = simple name filter; `order`/`dir` = sort. */
export interface BrowseListParams {
  search?: string;
  order?: string;
  dir?: "asc" | "desc";
}

/** Conduit query for a browse list request — only includes the params that are set. */
export const browseQuery = ({ search, order, dir }: BrowseListParams) => {
  const query: Record<string, string> = {};
  if (search) query.search = search;
  if (order) query.order = order;
  if (dir) query.dir = dir;
  return Object.keys(query).length ? { query } : undefined;
};
