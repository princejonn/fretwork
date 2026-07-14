import { useCache, useHandler, useSchema } from "@lindorm/pylon";
import { songLyricsHandler } from "../../../../features/lyrics/handlers/song-lyrics-handler.js";
import { songRequestSchema } from "../../../../features/search/schemas/song-request.js";
import type { ServerHttpMiddleware } from "../../../../types/context.js";

// GET /v1/songs/:songId/lyrics — the LRCLIB lyrics (synced + plain) the client writes next to a
// downloaded chart. Fetched imperatively at download time, so it's its own route rather than weight
// on the song detail payload.
export const GET: Array<ServerHttpMiddleware> = [
  useSchema(songRequestSchema),
  useCache("1d", "public"),
  useHandler(songLyricsHandler),
];
