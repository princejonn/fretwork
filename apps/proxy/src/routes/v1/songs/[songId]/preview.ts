import { useCache, useHandler, useSchema } from "@lindorm/pylon";
import { songPreviewHandler } from "../../../../features/search/handlers/song-preview-handler.js";
import { songRequestSchema } from "../../../../features/search/schemas/song-request.js";
import type { ServerHttpMiddleware } from "../../../../types/context.js";

// GET /v1/songs/:songId/preview — the lean audio-player payload (title/art + preview clip + provider).
export const GET: Array<ServerHttpMiddleware> = [
  useSchema(songRequestSchema),
  useCache("1d", "public"),
  useHandler(songPreviewHandler),
];
