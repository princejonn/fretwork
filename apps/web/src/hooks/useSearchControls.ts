import type { SearchRequest } from "@fretwork/contract";
import type { SuggestOption } from "@fretwork/ui";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  cycleSortTerms,
  parseSortString,
  serializeSortTerms,
  type SortTerm,
} from "@fretwork/core";
import { DEFAULT_PAGE_SIZE } from "./useBrowseControls";

// `?sort=relevance` — the explicit "no field sort" pick (also the default); the server then ranks by
// relevance (text-match on a query, else chartCount).
const RELEVANCE_SORT = "relevance";

export interface SearchControls {
  /** Live query input (for the field). */
  value: string;
  setValue: (value: string) => void;
  /** Debounced query (for the request). */
  search: string;

  /** Ordered multi-sort (first = most primary); empty = relevance (the default). URL-backed as `?sort=field:dir,…`. */
  sort: SortTerm[];
  /** Cycle one field off → asc → desc → off, promoting it to most-primary. */
  cycleSort: (field: string) => void;
  /** Select relevance (clear field sorts). Auto-applied while a query is active with no explicit sort. */
  selectRelevance: () => void;
  /** Set the sort to specific terms (empty = relevance) — the compact dropdown's pick. */
  setSort: (terms: SortTerm[]) => void;

  instruments: string[];
  difficulties: string[];
  flags: string[];
  setList: (key: FacetKey, values: string[]) => void;
  /** Severities to EXCLUDE — a chart with any problem at these levels is hidden ("No errors / …"). */
  excludeSeverities: string[];
  setExcludeSeverities: (values: string[]) => void;

  /** Id-based entity picks from the /suggest typeahead (artist/album/genre/author/source). */
  picks: Record<PickFacet, SuggestOption[]>;
  setPick: (facet: PickFacet, items: SuggestOption[]) => void;
  /** Numeric ranges (null end = open). */
  ranges: Record<RangeKey, Range>;
  setRange: (key: RangeKey, min: number | null, max: number | null) => void;
  /** Setlist membership (song is in any of these setlists). */
  setlistIds: string[];
  setSetlists: (ids: string[]) => void;
  /** Drum-type keys (4-lane / pro / 5-lane) → req.drumType. */
  drumTypes: string[];
  setDrumTypes: (values: string[]) => void;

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

type FacetKey = "instruments" | "difficulties" | "flags";
const FACET_PARAM: Record<FacetKey, string> = {
  instruments: "inst",
  difficulties: "diff",
  flags: "flags",
};

export type PickFacet = "artist" | "album" | "genre" | "author" | "source";
const PICK_PARAM: Record<PickFacet, string> = {
  artist: "artist",
  album: "album",
  genre: "genre",
  author: "author",
  source: "src",
};
const PICK_FACETS = Object.keys(PICK_PARAM) as PickFacet[];

export type RangeKey = "length" | "year" | "nps" | "maxNps";
export interface Range {
  min: number | null;
  max: number | null;
}
// `length`→lengthSec (seconds), `year`→year, `nps`→avgNps, `maxNps`→maxNps on the request.
const RANGE_PARAM: Record<RangeKey, string> = {
  length: "len",
  year: "yr",
  nps: "nps",
  maxNps: "xnps",
};

const csv = (params: URLSearchParams, key: string): string[] => {
  const raw = params.get(key);
  return raw ? raw.split(",").filter(Boolean) : [];
};

// A range is stored as "min-max" (either end may be blank). Values are non-negative, so "-" is safe.
const readRange = (params: URLSearchParams, key: string): Range => {
  const raw = params.get(key);
  if (!raw) return { min: null, max: null };
  const [lo, hi] = raw.split("-");
  const num = (part?: string) => (part ? Number(part) : null);
  return { min: num(lo), max: num(hi) };
};

const writeRange = (min: number | null, max: number | null): string =>
  min == null && max == null ? "" : `${min ?? ""}-${max ?? ""}`;

const asRange = (range: Range) =>
  range.min == null && range.max == null
    ? undefined
    : { min: range.min ?? undefined, max: range.max ?? undefined };

// A facet's picks are stored in the URL as a JSON array of [id, name] tuples (robust to any chars in
// the name), so chips + shareable links survive a reload. `songs` isn't stored (chips show name only).
const readPicks = (params: URLSearchParams, key: string): SuggestOption[] => {
  const raw = params.get(key);
  if (!raw) return [];
  try {
    const arr = JSON.parse(raw) as unknown;
    if (!Array.isArray(arr)) return [];
    return arr
      .filter((t): t is [string, string] => Array.isArray(t) && t.length === 2)
      .map(([id, name]) => ({ id, name, songs: 0 }));
  } catch {
    return [];
  }
};

const writePicks = (items: SuggestOption[]): string =>
  items.length ? JSON.stringify(items.map((i) => [i.id, i.name])) : "";

/**
 * URL-backed advanced-search controls: a debounced `?q=` plus `?sort=field:dir,…`, the facet lists
 * (`?inst`,`?diff`,`?flags`,`?issues`) and `?clean`. Shareable + back/forward-safe, and assembles
 * the contract `SearchRequest`. The page owns the vocab (from `/config`); this owns the state.
 */
export const useSearchControls = (
  delay = 300,
  preseed?: { instruments: string[]; difficulties: string[] },
): SearchControls => {
  const [params, setParams] = useSearchParams();

  const urlQuery = params.get("q") ?? "";
  const [value, setValue] = useState(urlQuery);
  const [search, setSearch] = useState(urlQuery);
  // Skip the page-reset on the first debounce (mount commits the URL's own query unchanged).
  const firstRun = useRef(true);

  // Pre-seed the instrument + difficulty facets from the user's settings — but only on a genuinely
  // fresh visit (URL has no params). A shared/deep-linked URL is respected verbatim, and once seeded
  // the facets are ordinary URL state (removable + shareable). Search itself stays pure; this is just
  // a starting point. Runs once (the ref guard makes later param changes no-ops).
  const preseeded = useRef(false);
  useEffect(() => {
    if (preseeded.current) return;
    preseeded.current = true;
    if (!preseed || Array.from(params.keys()).length > 0) return;
    const { instruments: pi, difficulties: pd } = preseed;
    if (pi.length === 0 && pd.length === 0) return;
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (pi.length) next.set(FACET_PARAM.instruments, pi.join(","));
        if (pd.length) next.set(FACET_PARAM.difficulties, pd.join(","));
        return next;
      },
      { replace: true },
    );
  }, [params, preseed, setParams]);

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
  // Sort resolution: an explicit `?sort=field:dir,…` orders by that; anything else — absent, or the
  // `relevance` sentinel — is relevance (the default). Relevance ([]) + a query = the server's
  // text-match ranking; relevance + no query = chartCount.
  const sort = useMemo(
    () => (sortRaw && sortRaw !== RELEVANCE_SORT ? parseSortString(sortRaw) : []),
    [sortRaw],
  );
  const sortParam = serializeSortTerms(sort);
  const instruments = csv(params, FACET_PARAM.instruments);
  const difficulties = csv(params, FACET_PARAM.difficulties);
  const flags = csv(params, FACET_PARAM.flags);
  const excludeSeverities = csv(params, "exclude");
  const picks = Object.fromEntries(
    PICK_FACETS.map((facet) => [facet, readPicks(params, PICK_PARAM[facet])]),
  ) as Record<PickFacet, SuggestOption[]>;
  const ranges = Object.fromEntries(
    (Object.keys(RANGE_PARAM) as RangeKey[]).map((key) => [
      key,
      readRange(params, RANGE_PARAM[key]),
    ]),
  ) as Record<RangeKey, Range>;
  const setlistIds = csv(params, "setlist");
  const drumTypes = csv(params, "drum");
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

  const selectRelevance = useCallback(
    () => patch((next) => next.set("sort", RELEVANCE_SORT)),
    [patch],
  );

  const setSort = useCallback(
    (terms: SortTerm[]) =>
      patch((next) =>
        next.set("sort", terms.length ? serializeSortTerms(terms) : RELEVANCE_SORT),
      ),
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

  const setExcludeSeverities = useCallback(
    (values: string[]) =>
      patch((next) =>
        values.length ? next.set("exclude", values.join(",")) : next.delete("exclude"),
      ),
    [patch],
  );

  const setPick = useCallback(
    (facet: PickFacet, items: SuggestOption[]) =>
      patch((next) => {
        const serialized = writePicks(items);
        if (serialized) next.set(PICK_PARAM[facet], serialized);
        else next.delete(PICK_PARAM[facet]);
      }),
    [patch],
  );

  const setRange = useCallback(
    (key: RangeKey, min: number | null, max: number | null) =>
      patch((next) => {
        const serialized = writeRange(min, max);
        if (serialized) next.set(RANGE_PARAM[key], serialized);
        else next.delete(RANGE_PARAM[key]);
      }),
    [patch],
  );

  const setSetlists = useCallback(
    (ids: string[]) =>
      patch((next) =>
        ids.length ? next.set("setlist", ids.join(",")) : next.delete("setlist"),
      ),
    [patch],
  );

  const setDrumTypes = useCallback(
    (values: string[]) =>
      patch((next) =>
        values.length ? next.set("drum", values.join(",")) : next.delete("drum"),
      ),
    [patch],
  );

  const clear = useCallback(() => {
    setValue("");
    setParams(new URLSearchParams(), { replace: true });
  }, [setParams]);

  const hasPicks = PICK_FACETS.some((facet) => picks[facet].length > 0);
  const hasRange = (Object.keys(ranges) as RangeKey[]).some(
    (key) => ranges[key].min != null || ranges[key].max != null,
  );
  const hasFacets =
    instruments.length > 0 ||
    difficulties.length > 0 ||
    flags.length > 0 ||
    excludeSeverities.length > 0 ||
    hasPicks ||
    hasRange ||
    setlistIds.length > 0 ||
    drumTypes.length > 0;
  const active = Boolean(search) || hasFacets;

  const request = useMemo<SearchRequest>(
    () => ({
      page,
      pageSize,
      query: search || undefined,
      sort, // [] = relevance (server ranks by chartCount); else the field sort
      instruments: instruments.length ? { values: instruments, mode: "any" } : undefined,
      difficulties: difficulties.length
        ? { values: difficulties, mode: "any" }
        : undefined,
      flags: flags.length ? Object.fromEntries(flags.map((f) => [f, true])) : undefined,
      excludeSeverities: excludeSeverities.length
        ? (excludeSeverities as SearchRequest["excludeSeverities"])
        : undefined,
      artistIds: picks.artist.length ? picks.artist.map((p) => p.id) : undefined,
      albumIds: picks.album.length ? picks.album.map((p) => p.id) : undefined,
      genreIds: picks.genre.length ? picks.genre.map((p) => p.id) : undefined,
      authorIds: picks.author.length ? picks.author.map((p) => p.id) : undefined,
      lengthSec: asRange(ranges.length),
      year: asRange(ranges.year),
      avgNps: asRange(ranges.nps),
      maxNps: asRange(ranges.maxNps),
      setlists: setlistIds.length ? setlistIds.map((id) => ({ id })) : undefined,
      drumType: drumTypes.length ? drumTypes : undefined,
      // For source the id IS the pack name.
      sources: picks.source.length ? picks.source.map((p) => p.id) : undefined,
    }),
    // Facet arrays are re-derived from the URL each render; key on their joined/serialized form.
    [
      search,
      sortParam,
      instruments.join(","),
      difficulties.join(","),
      flags.join(","),
      excludeSeverities.join(","),
      PICK_FACETS.map((f) => picks[f].map((p) => p.id).join(",")).join("|"),
      writeRange(ranges.length.min, ranges.length.max),
      writeRange(ranges.year.min, ranges.year.max),
      writeRange(ranges.nps.min, ranges.nps.max),
      writeRange(ranges.maxNps.min, ranges.maxNps.max),
      setlistIds.join(","),
      drumTypes.join(","),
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
    selectRelevance,
    setSort,
    instruments,
    difficulties,
    flags,
    setList,
    excludeSeverities,
    setExcludeSeverities,
    picks,
    setPick,
    ranges,
    setRange,
    setlistIds,
    setSetlists,
    drumTypes,
    setDrumTypes,
    page,
    setPage,
    pageSize,
    setPageSize,
    active,
    clear,
    request,
  };
};
