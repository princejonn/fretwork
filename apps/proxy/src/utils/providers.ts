/**
 * The external-music providers surfaced to clients as SongLinks. The "odesli" cursor sentinel row
 * (which tracks the aggregator's per-song staleness) is deliberately absent, so the DTO projection
 * filters SongLinks to this set and the sentinel never leaks into the API.
 *   - deezer / appleMusic / itunes — written by their direct enrichment workers.
 *   - tidal — direct client (keyed); spotify / youtube / soundcloud — filled best-effort via Odesli.
 * (Napster was dropped 2026-07: the service shut down + pivoted to AI, so a Napster link is dead.)
 */
export const DISPLAY_PROVIDERS = [
  "deezer",
  "appleMusic",
  "itunes",
  "tidal",
  "spotify",
  "youtube",
  "soundcloud",
] as const;
