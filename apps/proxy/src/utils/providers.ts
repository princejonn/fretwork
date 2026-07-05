/**
 * The external-music providers surfaced to clients as SongLinks. The "odesli" cursor sentinel row
 * (which tracks the aggregator's per-song staleness) is deliberately absent, so the DTO projection
 * filters SongLinks to this set and the sentinel never leaks into the API.
 *   - deezer / appleMusic / itunes — written by their direct enrichment workers.
 *   - tidal / spotify / youtube / napster / soundcloud — filled best-effort via the Odesli worker.
 */
export const DISPLAY_PROVIDERS = [
  "deezer",
  "appleMusic",
  "itunes",
  "tidal",
  "spotify",
  "youtube",
  "napster",
  "soundcloud",
] as const;
