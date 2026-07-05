import type { SearchRequest, SortField } from "@fretwork/contract";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";

const PAGE_SIZE = 50;
/** Sentinel sort meaning "no explicit sort" (backend relevance/default order). */
const RELEVANCE = "relevance";

export interface SearchControls {
  /** Live query input (for the field). */
  value: string;
  setValue: (value: string) => void;
  /** Debounced query (for the request). */
  search: string;

  sort: string;
  dir: "asc" | "desc";
  setSort: (sort: string, dir: "asc" | "desc") => void;

  instruments: string[];
  difficulties: string[];
  flags: string[];
  issues: string[];
  cleanOnly: boolean;
  setList: (key: FacetKey, values: string[]) => void;
  setCleanOnly: (on: boolean) => void;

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
 * URL-backed advanced-search controls: a debounced `?q=` plus `?sort`/`?dir`, the facet lists
 * (`?inst`,`?diff`,`?flags`,`?issues`) and `?clean`. Shareable + back/forward-safe, and assembles
 * the contract `SearchRequest`. The page owns the vocab (from `/config`); this owns the state.
 */
export const useSearchControls = (delay = 300): SearchControls => {
  const [params, setParams] = useSearchParams();

  const urlQuery = params.get("q") ?? "";
  const [value, setValue] = useState(urlQuery);
  const [search, setSearch] = useState(urlQuery);

  useEffect(() => {
    const id = setTimeout(() => {
      setSearch(value);
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (value) next.set("q", value);
          else next.delete("q");
          return next;
        },
        { replace: true },
      );
    }, delay);
    return () => clearTimeout(id);
  }, [value, delay, setParams]);

  const sort = params.get("sort") ?? RELEVANCE;
  const dir = (params.get("dir") as "asc" | "desc" | null) ?? "desc";
  const instruments = csv(params, FACET_PARAM.instruments);
  const difficulties = csv(params, FACET_PARAM.difficulties);
  const flags = csv(params, FACET_PARAM.flags);
  const issues = csv(params, FACET_PARAM.issues);
  const cleanOnly = params.get("clean") === "1";

  const patch = useCallback(
    (mutate: (next: URLSearchParams) => void) =>
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          mutate(next);
          return next;
        },
        { replace: true },
      ),
    [setParams],
  );

  const setSort = useCallback(
    (nextSort: string, nextDir: "asc" | "desc") =>
      patch((next) => {
        if (nextSort === RELEVANCE) {
          next.delete("sort");
          next.delete("dir");
        } else {
          next.set("sort", nextSort);
          next.set("dir", nextDir);
        }
      }),
    [patch],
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
      page: 1,
      pageSize: PAGE_SIZE,
      query: search || undefined,
      sort: sort !== RELEVANCE ? { field: sort as SortField, dir } : undefined,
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
      sort,
      dir,
      instruments.join(","),
      difficulties.join(","),
      flags.join(","),
      issues.join(","),
      cleanOnly,
    ],
  );

  return {
    value,
    setValue,
    search,
    sort,
    dir,
    setSort,
    instruments,
    difficulties,
    flags,
    issues,
    cleanOnly,
    setList,
    setCleanOnly,
    active,
    clear,
    request,
  };
};
