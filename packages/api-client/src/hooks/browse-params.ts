/** Shared params for the browse list hooks. `search` = simple name filter; `order`/`dir` = sort;
 *  `page` = 1-based page (omitted when 1 — the server default); `pageSize` = items per page;
 *  `category` = scope a list to one category (setlists: e.g. "festival"). */
export interface BrowseListParams {
  search?: string;
  order?: string;
  dir?: "asc" | "desc";
  page?: number;
  pageSize?: number;
  category?: string;
}

/** Conduit query for a browse list request — only includes the params that are set. */
export const browseQuery = ({
  search,
  order,
  dir,
  page,
  pageSize,
  category,
}: BrowseListParams) => {
  const query: Record<string, string | number> = {};
  if (search) query.search = search;
  if (order) query.order = order;
  if (dir) query.dir = dir;
  if (page && page > 1) query.page = page;
  if (pageSize) query.pageSize = pageSize;
  if (category) query.category = category;
  return Object.keys(query).length ? { query } : undefined;
};
