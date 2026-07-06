import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";

/** Per-page choices for the browse/search lists: 25-step bumps up to the server's 250 cap. The
 *  client owns page size (sent on every request); 100 is the default. */
export const PAGE_SIZE_OPTIONS = [25, 50, 75, 100, 125, 150, 175, 200, 225, 250];
export const DEFAULT_PAGE_SIZE = 100;

export interface BrowseControls {
  /** Live filter input value (for the field). */
  value: string;
  setValue: (value: string) => void;
  /** Debounced filter value (for the query). */
  search: string;
  /** Commit a query immediately (no debounce) — for the A–Z letter bar. Resets to page 1. */
  setQuery: (query: string) => void;
  /** Sort field + direction, URL-backed. */
  order: string;
  dir: "asc" | "desc";
  setSort: (order: string, dir: "asc" | "desc") => void;
  /** 1-based page, URL-backed. Resets to 1 whenever the query or sort changes. */
  page: number;
  setPage: (page: number) => void;
  /** Items per page (`?size=`, default 50). Changing it resets to page 1. */
  pageSize: number;
  setPageSize: (size: number) => void;
}

/**
 * URL-backed browse controls: a debounced `?q=` filter, `?sort=` / `?dir=`, and `?page=` — shareable,
 * back/forward-safe. `defaultOrder` / `defaultDir` are the endpoint's own defaults (shown until the
 * user picks a sort). Basic per-page browsing; advanced search is its own screen.
 */
export const useBrowseControls = (
  defaultOrder: string,
  defaultDir: "asc" | "desc" = "desc",
  delay = 300,
): BrowseControls => {
  const [params, setParams] = useSearchParams();

  const urlQuery = params.get("q") ?? "";
  const [value, setValue] = useState(urlQuery);
  const [search, setSearch] = useState(urlQuery);
  // Skip the page-reset on the first debounce (mount commits the URL's own query unchanged).
  const firstRun = useRef(true);

  useEffect(() => {
    const id = setTimeout(() => {
      setSearch(value);
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (value) next.set("q", value);
          else next.delete("q");
          if (!firstRun.current) next.delete("page"); // query changed → back to page 1
          return next;
        },
        { replace: true },
      );
      firstRun.current = false;
    }, delay);
    return () => clearTimeout(id);
  }, [value, delay, setParams]);

  const order = params.get("sort") ?? defaultOrder;
  const dir = (params.get("dir") as "asc" | "desc" | null) ?? defaultDir;
  const page = Math.max(1, Number(params.get("page")) || 1);
  const pageSize = Number(params.get("size")) || DEFAULT_PAGE_SIZE;

  // Commit a query without waiting for the debounce (the letter bar is a click, not typing).
  const setQuery = (query: string) => {
    setValue(query);
    setSearch(query);
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (query) next.set("q", query);
        else next.delete("q");
        next.delete("page");
        return next;
      },
      { replace: true },
    );
  };

  const setSort = (nextOrder: string, nextDir: "asc" | "desc") =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set("sort", nextOrder);
        next.set("dir", nextDir);
        next.delete("page"); // sort changed → back to page 1
        return next;
      },
      { replace: true },
    );

  const setPage = (nextPage: number) => {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (nextPage > 1) next.set("page", String(nextPage));
        else next.delete("page");
        return next;
      },
      { replace: true },
    );
    window.scrollTo({ top: 0 });
  };

  const setPageSize = (size: number) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (size !== DEFAULT_PAGE_SIZE) next.set("size", String(size));
        else next.delete("size");
        next.delete("page"); // page count changed → back to page 1
        return next;
      },
      { replace: true },
    );

  return {
    value,
    setValue,
    search,
    setQuery,
    order,
    dir,
    setSort,
    page,
    setPage,
    pageSize,
    setPageSize,
  };
};
