import { z } from "zod";

// Shared list-query primitives for the browse endpoints. proxy-internal input
// validation (server-side only) — camelCase, since pylon merges + camelCases
// body/query/path into ctx.data before useSchema validates against these.
export const page = z.number().int().min(1).default(1);
export const pageSize = z.number().int().min(1).max(256).default(50);
export const dir = z.enum(["asc", "desc"]).default("desc");
// Optional simple name filter for the browse lists (case-insensitive "contains"). Empty/whitespace
// is treated as "no filter" by the handlers. Advanced querying lives on the dedicated /search.
export const search = z.string().trim().max(100).optional();
