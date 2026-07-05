import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";

export interface BrowseControls {
  /** Live filter input value (for the field). */
  value: string;
  setValue: (value: string) => void;
  /** Debounced filter value (for the query). */
  search: string;
  /** Sort field + direction, URL-backed. */
  order: string;
  dir: "asc" | "desc";
  setSort: (order: string, dir: "asc" | "desc") => void;
}

/**
 * URL-backed browse controls: a debounced `?q=` filter plus `?sort=` / `?dir=` — shareable,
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

  const order = params.get("sort") ?? defaultOrder;
  const dir = (params.get("dir") as "asc" | "desc" | null) ?? defaultDir;

  const setSort = (nextOrder: string, nextDir: "asc" | "desc") =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set("sort", nextOrder);
        next.set("dir", nextDir);
        return next;
      },
      { replace: true },
    );

  return { value, setValue, search, order, dir, setSort };
};
