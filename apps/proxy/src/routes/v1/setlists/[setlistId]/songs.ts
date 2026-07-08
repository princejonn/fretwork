import { useCache, useHandler, useSchema } from "@lindorm/pylon";
import { setlistSongsRequestSchema } from "../../../../features/browse/schemas/setlist-songs-request.js";
import { setlistSongsHandler } from "../../../../features/browse/handlers/setlist-songs-handler.js";
import type { ServerHttpMiddleware } from "../../../../types/context.js";

// GET /v1/setlists/:setlistId/songs — the setlist's tracklist (incl. missing).
export const GET: Array<ServerHttpMiddleware> = [
  useSchema(setlistSongsRequestSchema),
  useCache("1d", "public"),
  useHandler(setlistSongsHandler),
];
