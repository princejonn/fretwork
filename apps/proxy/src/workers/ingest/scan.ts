import type { Conduit } from "@lindorm/conduit";
import { enchorSearchResponseSchema } from "./enchor/enchor-schema.js";
import type { EnchorRow } from "./transform.js";

/** Hard cap enforced by enchor: "Getting more than 250 results at a time is not supported". */
export const ENCHOR_MAX_PER_PAGE = 250;

export type ScanPage = {
  /** `chartIdAfter` value used for this request. */
  cursor: number;
  /** enchor's authoritative unique match count for the query. */
  found: number;
  /** Deduped chart ids in this page. */
  uniqueChartIds: number[];
  /**
   * The page's full rows (verbatim from enchor, incl. boundary duplicates). The
   * schema only validates `chartId` for paging, but the raw body carries every
   * field — so a live loader can transform + upsert without a disk round-trip.
   */
  rows: EnchorRow[];
  /** Rows returned including enchor's boundary-duplicate rows. */
  rawCount: number;
  /** Highest chart id in the page = the next cursor. */
  maxChartId: number;
};

export type ScanResult = {
  pages: number;
  uniqueCharts: number;
  lastCursor: number;
  found: number;
};

export type ScanOptions = {
  client: Conduit;
  /** Defaults to the 250 cap. */
  perPage?: number;
  /** Resume point; the first request uses `max(1, startAfter)` (enchor requires chartIdAfter > 0). */
  startAfter?: number;
  /** Extra filters merged into every request body, e.g. `{ modifiedAfter }` for the delta. */
  baseBody?: Record<string, unknown>;
  /** Called after each page is fetched (and captured) — the ingest worker loads its `rows`. */
  onPage?: (page: ScanPage) => void | Promise<void>;
};

const dedupeChartIds = (rows: Array<{ chartId: number }>): number[] => [
  ...new Set(rows.map((row) => row.chartId)),
];

/**
 * Page `api.enchor.us/search/advanced` by the monotonic `chartIdAfter` cursor
 * (the same loop backs both the full backfill and the `modifiedAfter` delta —
 * the delta just passes `baseBody: { modifiedAfter }`). Each page is captured to
 * disk by the conduit middleware; here we only read it to advance the cursor,
 * drop the boundary-duplicate rows (deduped by `chartId`), and report progress.
 */
export const scanByCursor = async (options: ScanOptions): Promise<ScanResult> => {
  const perPage = Math.min(options.perPage ?? ENCHOR_MAX_PER_PAGE, ENCHOR_MAX_PER_PAGE);

  let cursor = options.startAfter ?? 0;
  let pages = 0;
  let uniqueCharts = 0;
  let found = 0;

  for (;;) {
    // enchor requires chartIdAfter > 0, so the first request (cursor 0) uses 1. Verified
    // 2026-07-03 against api.enchor.us: with a cursor, results page ASCENDING and
    // chartIdAfter is INCLUSIVE (returns id >= cursor), and the lowest chart id is ~328337
    // — so chartIdAfter=1 captures the whole catalog, nothing is missed. Inclusive means
    // each resume re-returns the boundary chart; the `seen` set / dedupe drops it.
    const requestCursor = Math.max(1, cursor);
    const body = { ...options.baseBody, chartIdAfter: requestCursor, per_page: perPage };

    const response = await options.client.post("/search/advanced", { body });
    const { found: pageFound, data } = enchorSearchResponseSchema.parse(response.data);
    // The schema strips to `chartId`; the raw body keeps every field (same order).
    const rows = (response.data as { data?: EnchorRow[] }).data ?? [];

    const uniqueChartIds = dedupeChartIds(data);
    if (uniqueChartIds.length === 0) break;

    const maxChartId = Math.max(...uniqueChartIds);
    // The cursor must strictly advance. If enchor ever returns a full page whose max id
    // doesn't move past the request cursor, stop instead of looping forever — the next
    // run resumes from the DB cursor.
    if (maxChartId <= requestCursor) break;
    pages += 1;
    uniqueCharts += uniqueChartIds.length;
    found = pageFound;
    cursor = maxChartId;

    await options.onPage?.({
      cursor: requestCursor,
      found: pageFound,
      uniqueChartIds,
      rows,
      rawCount: data.length,
      maxChartId,
    });

    // A short page (fewer rows than requested) is the last one.
    if (data.length < perPage) break;
  }

  return { pages, uniqueCharts, lastCursor: cursor, found };
};
