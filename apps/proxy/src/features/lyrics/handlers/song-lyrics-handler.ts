import type { SongLyricsResponse } from "@fretwork/contract";
import { InternalServerError, NotFoundError } from "@lindorm/errors";
import type { ServerHandler } from "../../../types/context.js";
import { songRequestSchema } from "../../search/schemas/song-request.js";
import { songLyricsById } from "../queries/song-lyrics-by-id.js";

/** `GET /v1/songs/:songId/lyrics` — the LRCLIB lyrics the client writes alongside a downloaded chart;
 *  404 when the song is unknown or we have no matched lyrics for it (the common case — coverage is
 *  partial, so the client treats a 404 as "no lyrics", not an error). */
export const songLyricsHandler: ServerHandler<
  typeof songRequestSchema,
  SongLyricsResponse
> = async (ctx) => {
  if (!ctx.db)
    throw new InternalServerError("Proteus source not configured", {
      code: "proteus_not_configured",
    });

  const { songId } = ctx.data;
  const lyrics = await songLyricsById(ctx.db, songId);
  if (!lyrics) {
    throw new NotFoundError("Song lyrics not found", {
      code: "song_lyrics_not_found",
      data: { songId },
    });
  }

  return { body: lyrics };
};
