/** Shared params for the browse list hooks. `search` = simple case-insensitive name filter. */
export interface BrowseListParams {
  search?: string;
}

/** Conduit query for a browse list request — omit `search` entirely when empty. */
export const browseQuery = ({ search }: BrowseListParams) =>
  search ? { query: { search } } : undefined;
