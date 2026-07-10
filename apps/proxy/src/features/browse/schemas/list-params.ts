import { z } from "zod";

// Shared list-query primitives for the browse endpoints. proxy-internal input
// validation (server-side only) — camelCase, since pylon merges + camelCases
// body/query/path into ctx.data before useSchema validates against these.
export const page = z.number().int().min(1).default(1);
export const pageSize = z.number().int().min(1).max(200).default(50);
export const dir = z.enum(["asc", "desc"]).default("desc");
// Optional simple name filter for the browse lists (case-insensitive "contains"). Empty/whitespace
// is treated as "no filter" by the handlers. Advanced querying lives on the dedicated /search.
export const search = z.string().trim().max(100).optional();

// The A–Z prefix filter (the letter bar) — `name ILIKE 'x%'` (case-insensitive). Separate from `search`
// (free-text → relevance) and mutually exclusive with it in the UI. Empty/absent → no prefix.
export const prefix = z.string().trim().max(20).optional();

// Opinionated browse from the user's settings: comma-separated required instrument config keys +
// required author ids. When set, a list shows only items with ONE chart covering EVERY required
// instrument AND by one of the required authors. Empty/absent → no requirement. (Search stays pure —
// these are browse-only.)
const csvList = z
  .string()
  .trim()
  .optional()
  .transform((s) =>
    s
      ? s
          .split(",")
          .map((x) => x.trim())
          .filter(Boolean)
      : [],
  );
export const requiredInstruments = csvList;
export const requiredAuthors = csvList;
// `<instrument>:<tier>` pairs — required difficulty tiers scoped to their instrument (e.g. "guitar:hard"),
// so a list shows only items with a chart charting that tier ON that instrument.
export const requiredDifficulties = csvList;
