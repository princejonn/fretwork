/**
 * True when the conduit cache middleware served this response from the on-disk capture (a HIT,
 * stamped `x-conduit-cache-middleware: HIT`). The enrichment workers throttle to a provider's burst
 * limit only on a live MISS — a disk replay carries no rate-limit cost, so they play through HITs at
 * full speed. One flag per (sequential) client covers the last request.
 */
export const isCacheHit = (res: { headers?: Record<string, unknown> }): boolean =>
  res.headers?.["x-conduit-cache-middleware"] === "HIT";
