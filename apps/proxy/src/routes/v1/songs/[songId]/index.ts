import { useCache, useHandler, useSchema } from "@lindorm/pylon";
import { songHandler } from "../../../../features/search/handlers/song-handler.js";
import { songRequestSchema } from "../../../../features/search/schemas/song-request.js";
import type { ServerHttpMiddleware } from "../../../../types/context.js";

// GET /v1/songs/:songId — one song with charts, download URLs, and links.
export const GET: Array<ServerHttpMiddleware> = [
  useSchema(songRequestSchema),
  useCache("1d", "public"),
  useHandler(songHandler),
];
