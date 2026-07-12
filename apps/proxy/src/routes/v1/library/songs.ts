import { librarySongsRequestSchema } from "@fretwork/contract";
import { useHandler, useSchema } from "@lindorm/pylon";
import { librarySongsHandler } from "../../../features/library/handlers/library-songs-handler.js";
import type { ServerHttpMiddleware } from "../../../types/context.js";

// POST — hydrate a page of the desktop Library's owned songs as browse cards. Not cached: the body is a
// per-user song-id list.
export const POST: Array<ServerHttpMiddleware> = [
  useSchema(librarySongsRequestSchema),
  useHandler(librarySongsHandler),
];
