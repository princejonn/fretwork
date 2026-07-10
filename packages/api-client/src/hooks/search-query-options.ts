/**
 * Cache tuning shared by every `/v1/search/*` hook. A search result is a pure function of its
 * `(query, page, filters)` key — it doesn't change under the user mid-session — so we cache it far
 * harder than the browse-wide defaults: revisiting a page already loaded is served from cache with NO
 * background refetch (long `staleTime`), and pages survive navigating away from `/search` and back
 * (long `gcTime`). Combined with `keepPreviousData` + the page-scoped query keys, stepping through the
 * multi-entity sections never re-pulls a page you've already seen.
 */
export const SEARCH_CACHE = {
  staleTime: 5 * 60_000,
  gcTime: 30 * 60_000,
} as const;
