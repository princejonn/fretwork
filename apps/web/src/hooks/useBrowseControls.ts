import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  cycleSortTerms,
  parseSortString,
  serializeSortTerms,
  type SortTerm,
} from "@fretwork/core";

/** Per-page choices for the browse/search lists: 20-step bumps up to 200 (at the server cap). Round increments read cleanly; the song grid is responsive (1 / 2 / 3 cols), so no
 *  single size tiles every layout — round beats "divisible". The client owns page size (sent on
 *  every request); 100 is the default. */
export const PAGE_SIZE_OPTIONS = [20, 40, 60, 80, 100, 120, 140, 160, 180, 200];
export const DEFAULT_PAGE_SIZE = 100;
// `?sort=relevance` — the explicit "no field sort" pick; the server then applies its default order.
const RELEVANCE_SORT = "relevance";

export interface BrowseControls {
  /** Live filter input value (for the field). */
  value: string;
  setValue: (value: string) => void;
  /** Debounced filter value (for the query). */
  search: string;
  /** The active A–Z prefix filter (letter bar), or null. Mutually exclusive with the text `search`. */
  prefix: string | null;
  /** Set the A–Z prefix filter (letter, or null to clear). Clears the text search. Resets to page 1. */
  setPrefix: (letter: string | null) => void;
  /** Ordered multi-sort (first = most primary), URL-backed as `?sort=field:dir,…`. */
  sort: SortTerm[];
  /** The serialized `field:dir,…` string to hand to the browse hook. */
  sortParam: string;
  /** Cycle one field off → asc → desc → off, promoting it to most-primary. Resets to page 1. */
  cycleSort: (field: string) => void;
  /** Select relevance (clear field sorts). Auto-applied while a query is active with no explicit sort. */
  selectRelevance: () => void;
  /** 1-based page, URL-backed. Resets to 1 whenever the query or sort changes. */
  page: number;
  setPage: (page: number) => void;
  /** Items per page (`?size=`; {@link DEFAULT_PAGE_SIZE}). Changing it resets to page 1. */
  pageSize: number;
  setPageSize: (size: number) => void;
}

/**
 * URL-backed browse controls: a debounced `?q=` filter, `?sort=` / `?dir=`, and `?page=` — shareable,
 * back/forward-safe. `defaultOrder` / `defaultDir` are the endpoint's own defaults (shown until the
 * user picks a sort). Basic per-page browsing; advanced search is its own screen.
 */
export const useBrowseControls = (
  defaultSort: SortTerm[],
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
          if (value) {
            next.set("q", value);
            next.delete("prefix"); // typing search clears the letter filter (mutually exclusive)
          } else next.delete("q");
          if (!firstRun.current) next.delete("page"); // query changed → back to page 1
          return next;
        },
        { replace: true },
      );
      firstRun.current = false;
    }, delay);
    return () => clearTimeout(id);
  }, [value, delay, setParams]);

  const sortRaw = params.get("sort");
  // ?sort=relevance → relevance (no field sort → server default order); absent + a query → relevance
  // auto-selected (rank the name matches); absent + no query → the resting default (name asc).
  const sort =
    sortRaw === RELEVANCE_SORT
      ? []
      : sortRaw
        ? parseSortString(sortRaw)
        : search
          ? []
          : defaultSort;
  const sortParam = serializeSortTerms(sort);
  const prefix = params.get("prefix");
  const page = Math.max(1, Number(params.get("page")) || 1);
  const pageSize = Number(params.get("size")) || DEFAULT_PAGE_SIZE;

  // The A–Z letter bar is a prefix filter, mutually exclusive with the text search — so clear `q`
  // (and the field) when a letter is picked. A click, not typing, so it commits immediately.
  const setPrefix = (letter: string | null) => {
    setValue("");
    setSearch("");
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (letter) next.set("prefix", letter);
        else next.delete("prefix");
        next.delete("q");
        next.delete("page");
        return next;
      },
      { replace: true },
    );
  };

  const cycleSort = (field: string) => {
    const nextSort = cycleSortTerms(sort, field);
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        // Empty → drop the param (server applies the endpoint's default sort).
        if (nextSort.length) next.set("sort", serializeSortTerms(nextSort));
        else next.delete("sort");
        next.delete("page"); // sort changed → back to page 1
        return next;
      },
      { replace: true },
    );
  };

  const selectRelevance = () =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set("sort", RELEVANCE_SORT);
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
    prefix,
    setPrefix,
    sort,
    sortParam,
    cycleSort,
    selectRelevance,
    page,
    setPage,
    pageSize,
    setPageSize,
  };
};
