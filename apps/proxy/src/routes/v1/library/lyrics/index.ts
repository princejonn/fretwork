import { libraryLyricsRequestSchema } from "@fretwork/contract";
import { useHandler, useSchema } from "@lindorm/pylon";
import { libraryLyricsHandler } from "../../../../features/library/handlers/library-lyrics-handler.js";
import type { ServerHttpMiddleware } from "../../../../types/context.js";

// POST — the injectable lyrics for a batch of ALREADY-INSTALLED songs (the desktop's library). Not
// cached, for the same reason as the other /v1/library routes: the cache key is the body, and the body
// is a per-user song-id set (one user's library), so it would store a multi-KB LRC payload per unique
// library and virtually never hit. (Contrast `/v1/songs/charts`, which IS cached: its body enumerates a
// shared collection — an album/artist/setlist — so the same body recurs across users.)
export const POST: Array<ServerHttpMiddleware> = [
  useSchema(libraryLyricsRequestSchema),
  useHandler(libraryLyricsHandler),
];
