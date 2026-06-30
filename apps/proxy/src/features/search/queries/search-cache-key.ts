import type { SearchRequest } from "@fretwork/contract";
import { createHash } from "node:crypto";

/**
 * A stable cache key for a search request. The request is already normalized
 * (zod has applied defaults, so omitted == explicit-default), and its key order
 * is deterministic, so hashing its JSON yields one key per distinct query —
 * page/pageSize included, so each cached entry is a single page.
 */
export const searchCacheKey = (req: SearchRequest): string =>
  "search:" + createHash("sha256").update(JSON.stringify(req)).digest("hex").slice(0, 32);
