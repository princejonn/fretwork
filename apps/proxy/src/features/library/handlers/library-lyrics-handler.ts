import {
  libraryLyricsRequestSchema,
  type LibraryLyricsResponse,
} from "@fretwork/contract";
import { InternalServerError } from "@lindorm/errors";
import type { ServerHandler } from "../../../types/context.js";
import { libraryLyrics } from "../queries/library-lyrics.js";

/**
 * `POST /v1/library/lyrics` — the injectable lyrics for a batch of owned songs, so the desktop can add
 * lyrics to charts it ALREADY installed (Bridge's `ilsGetChartsMissing`): scan → `POST /v1/library/resolve`
 * → these song ids → inject.
 *
 * Only songs we can actually inject come back (matched + synced + not instrumental); the rest are simply
 * absent — no 404, no nulls, so `body.length` is "we have lyrics for N of them".
 */
export const libraryLyricsHandler: ServerHandler<
  typeof libraryLyricsRequestSchema,
  LibraryLyricsResponse
> = async (ctx) => {
  if (!ctx.db)
    throw new InternalServerError("Proteus source not configured", {
      code: "proteus_not_configured",
    });

  const { songIds } = ctx.data;

  return { body: await libraryLyrics(ctx.db, songIds) };
};
