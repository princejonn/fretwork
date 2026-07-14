import {
  libraryLyricsAvailableRequestSchema,
  type LibraryLyricsAvailableResponse,
} from "@fretwork/contract";
import { InternalServerError } from "@lindorm/errors";
import type { ServerHandler } from "../../../types/context.js";
import { libraryLyricsAvailable } from "../queries/library-lyrics-available.js";

/**
 * `POST /v1/library/lyrics/available` — of these owned songs, which could we actually inject lyrics into?
 * Ids only, no LRC.
 *
 * The desktop Library asks this on load so its "Add lyrics (N)" action can be honest: N counts only the
 * charts we can really fix, and the action is hidden at zero. Fetching the LRCs themselves just to count
 * them would move megabytes on every page load.
 */
export const libraryLyricsAvailableHandler: ServerHandler<
  typeof libraryLyricsAvailableRequestSchema,
  LibraryLyricsAvailableResponse
> = async (ctx) => {
  if (!ctx.db)
    throw new InternalServerError("Proteus source not configured", {
      code: "proteus_not_configured",
    });

  const { songIds } = ctx.data;

  return { body: await libraryLyricsAvailable(ctx.db, songIds) };
};
