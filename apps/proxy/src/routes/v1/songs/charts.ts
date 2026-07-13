import { songChartsRequestSchema } from "@fretwork/contract";
import { useCache, useHandler, useSchema } from "@lindorm/pylon";
import { songChartsHandler } from "../../../features/search/handlers/song-charts-handler.js";
import type { ServerHttpMiddleware } from "../../../types/context.js";

// POST /v1/songs/charts — full charts (download URLs) for a batch of song ids (bulk download). A
// static sibling of the dynamic `songs/:songId` route; the scanner resolves static before dynamic
// (same as `charts/recent` beside `charts/:chartId`). All /search-family reads are POST for richer bodies.
export const POST: Array<ServerHttpMiddleware> = [
  useSchema(songChartsRequestSchema),
  useCache("1d", "public"),
  useHandler(songChartsHandler),
];
