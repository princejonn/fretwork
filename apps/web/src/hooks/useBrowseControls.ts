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

// Per-page sort preference, persisted so each browse list reopens in the order you last used. Relevance
// (the default) serializes to "" — indistinguishable from unset, which is fine since both mean
// relevance. Read once at mount; used only when the URL carries no `?sort`.
const SORT_STORAGE_PREFIX = "fretwork.browseSort.";
const readStoredSort = (key: string): SortTerm[] => {
  try {
    return parseSortString(localStorage.getItem(SORT_STORAGE_PREFIX + key) ?? "");
  } catch {
    return [];
  }
};
const writeStoredSort = (key: string, terms: SortTerm[]): void => {
  try {
    localStorage.setItem(SORT_STORAGE_PREFIX + key, serializeSortTerms(terms));
  } catch {
    // localStorage unavailable (private mode / disabled) — the preference just won't persist.
  }
};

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
  /** Ordered multi-sort (first = most primary); empty = relevance (the default). URL-backed as
   *  `?sort=field:dir,…`; persisted per page in localStorage. */
  sort: SortTerm[];
  /** The serialized `field:dir,…` string to hand to the browse hook. */
  sortParam: string;
  /** Cycle one field off → asc → desc → off, promoting it to most-primary. Persists + resets page. */
  cycleSort: (field: string) => void;
  /** Select relevance (clear field sorts) — the default. Persists + resets page. */
  selectRelevance: () => void;
  /** Set the sort to specific terms (empty = relevance) — the compact dropdown's pick. Persists. */
  setSort: (terms: SortTerm[]) => void;
  /** 1-based page, URL-backed. Resets to 1 whenever the query or sort changes. */
  page: number;
  setPage: (page: number) => void;
  /** Items per page (`?size=`; {@link DEFAULT_PAGE_SIZE}). Changing it resets to page 1. */
  pageSize: number;
  setPageSize: (size: number) => void;
}

/**
 * URL-backed browse controls: a debounced `?q=` filter, `?prefix=` letter bar, `?sort=`, and `?page=` —
 * shareable, back/forward-safe. `storageKey` names this page's sort preference in localStorage; the
 * sort defaults to **relevance** and, when the URL has no `?sort`, falls back to that stored preference.
 * Basic per-page browsing; advanced search is its own screen.
 */
export const useBrowseControls = (storageKey: string, delay = 300): BrowseControls => {
  const [params, setParams] = useSearchParams();

  const urlQuery = params.get("q") ?? "";
  const [value, setValue] = useState(urlQuery);
  const [search, setSearch] = useState(urlQuery);
  // Skip the page-reset on the first debounce (mount commits the URL's own query unchanged).
  const firstRun = useRef(true);
  // This page's persisted sort preference (read once); used only when the URL carries no `?sort`.
  const [storedSort] = useState(() => readStoredSort(storageKey));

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
  // ?sort=relevance → relevance ([]); a field sort → that; no ?sort → the persisted preference
  // (relevance by default). Relevance ([]) + a query = the server's text-match ranking.
  const sort =
    sortRaw === RELEVANCE_SORT ? [] : sortRaw ? parseSortString(sortRaw) : storedSort;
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

  // Persist the new sort (so the page reopens the same way) and mirror it into the URL (shareable).
  // Relevance ([]) is written as the `?sort=relevance` sentinel so it's explicit, not "unset".
  const commitSort = (nextSort: SortTerm[]) => {
    writeStoredSort(storageKey, nextSort);
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set("sort", nextSort.length ? serializeSortTerms(nextSort) : RELEVANCE_SORT);
        next.delete("page"); // sort changed → back to page 1
        return next;
      },
      { replace: true },
    );
  };

  const cycleSort = (field: string) => commitSort(cycleSortTerms(sort, field));

  const selectRelevance = () => commitSort([]);

  const setSort = (terms: SortTerm[]) => commitSort(terms);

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
    setSort,
    page,
    setPage,
    pageSize,
    setPageSize,
  };
};
