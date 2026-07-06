import type { SearchRequest } from "@fretwork/contract";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  cycleSortTerms,
  parseSortString,
  serializeSortTerms,
  type SortTerm,
} from "./sort";
import { DEFAULT_PAGE_SIZE } from "./useBrowseControls";

export interface SearchControls {
  /** Live query input (for the field). */
  value: string;
  setValue: (value: string) => void;
  /** Debounced query (for the request). */
  search: string;

  /** Ordered multi-sort (first = most primary); empty = relevance. URL-backed as `?sort=field:dir,…`. */
  sort: SortTerm[];
  /** Cycle one field off → asc → desc → off, promoting it to most-primary. */
  cycleSort: (field: string) => void;

  instruments: string[];
  difficulties: string[];
  flags: string[];
  issues: string[];
  cleanOnly: boolean;
  setList: (key: FacetKey, values: string[]) => void;
  setCleanOnly: (on: boolean) => void;

  /** 1-based page, URL-backed. Resets to 1 whenever the query or any facet changes. */
  page: number;
  setPage: (page: number) => void;
  /** Items per page (`?size=`, default 50). Changing it resets to page 1. */
  pageSize: number;
  setPageSize: (size: number) => void;

  /** True when a query or any facet is active (gate the request on this). */
  active: boolean;
  clear: () => void;
  /** The assembled search request (memoised). */
  request: SearchRequest;
}

type FacetKey = "instruments" | "difficulties" | "flags" | "issues";
const FACET_PARAM: Record<FacetKey, string> = {
  instruments: "inst",
  difficulties: "diff",
  flags: "flags",
  issues: "issues",
};

const csv = (params: URLSearchParams, key: string): string[] => {
  const raw = params.get(key);
  return raw ? raw.split(",").filter(Boolean) : [];
};

/**
 * URL-backed advanced-search controls: a debounced `?q=` plus `?sort=field:dir,…`, the facet lists
 * (`?inst`,`?diff`,`?flags`,`?issues`) and `?clean`. Shareable + back/forward-safe, and assembles
 * the contract `SearchRequest`. The page owns the vocab (from `/config`); this owns the state.
 */
export const useSearchControls = (delay = 300): SearchControls => {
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

  const sortRaw = params.get("sort");
  const sort = useMemo(() => (sortRaw ? parseSortString(sortRaw) : []), [sortRaw]);
  const sortParam = serializeSortTerms(sort);
  const instruments = csv(params, FACET_PARAM.instruments);
  const difficulties = csv(params, FACET_PARAM.difficulties);
  const flags = csv(params, FACET_PARAM.flags);
  const issues = csv(params, FACET_PARAM.issues);
  const cleanOnly = params.get("clean") === "1";
  const page = Math.max(1, Number(params.get("page")) || 1);
  const pageSize = Number(params.get("size")) || DEFAULT_PAGE_SIZE;

  // Every facet/sort mutation resets to page 1 (the new filter has its own page count).
  const patch = useCallback(
    (mutate: (next: URLSearchParams) => void) =>
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          mutate(next);
          next.delete("page");
          return next;
        },
        { replace: true },
      ),
    [setParams],
  );

  const setPage = useCallback(
    (nextPage: number) => {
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
    },
    [setParams],
  );

  const setPageSize = useCallback(
    (size: number) =>
      patch((next) => {
        if (size !== DEFAULT_PAGE_SIZE) next.set("size", String(size));
        else next.delete("size");
      }),
    [patch],
  );

  const cycleSort = useCallback(
    (field: string) =>
      patch((next) => {
        const nextSort = cycleSortTerms(sort, field);
        if (nextSort.length) next.set("sort", serializeSortTerms(nextSort));
        else next.delete("sort");
      }),
    [patch, sort],
  );

  const setList = useCallback(
    (key: FacetKey, values: string[]) =>
      patch((next) => {
        if (values.length) next.set(FACET_PARAM[key], values.join(","));
        else next.delete(FACET_PARAM[key]);
      }),
    [patch],
  );

  const setCleanOnly = useCallback(
    (on: boolean) =>
      patch((next) => (on ? next.set("clean", "1") : next.delete("clean"))),
    [patch],
  );

  const clear = useCallback(() => {
    setValue("");
    setParams(new URLSearchParams(), { replace: true });
  }, [setParams]);

  const hasFacets =
    instruments.length > 0 ||
    difficulties.length > 0 ||
    flags.length > 0 ||
    issues.length > 0 ||
    cleanOnly;
  const active = Boolean(search) || hasFacets;

  const request = useMemo<SearchRequest>(
    () => ({
      page,
      pageSize,
      query: search || undefined,
      sort, // empty = relevance (resolved server-side)
      instruments: instruments.length ? { values: instruments, mode: "any" } : undefined,
      difficulties: difficulties.length
        ? { values: difficulties, mode: "any" }
        : undefined,
      flags: flags.length ? Object.fromEntries(flags.map((f) => [f, true])) : undefined,
      issues: issues.length ? { values: issues, mode: "any" } : undefined,
      hasIssues: cleanOnly ? false : undefined,
    }),
    // Facet arrays are re-derived from the URL each render; key on their joined form.
    [
      search,
      sortParam,
      instruments.join(","),
      difficulties.join(","),
      flags.join(","),
      issues.join(","),
      cleanOnly,
      page,
      pageSize,
    ],
  );

  return {
    value,
    setValue,
    search,
    sort,
    cycleSort,
    instruments,
    difficulties,
    flags,
    issues,
    cleanOnly,
    setList,
    setCleanOnly,
    page,
    setPage,
    pageSize,
    setPageSize,
    active,
    clear,
    request,
  };
};
