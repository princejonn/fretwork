import type { SongDetail } from "@fretwork/contract";
import { InternalServerError, NotFoundError } from "@lindorm/errors";
import type { ServerHandler } from "../../../types/context.js";
import { songById } from "../queries/song-by-id.js";
import { songRequestSchema } from "../schemas/song-request.js";

/** `GET /v1/songs/:songId` — one song with its full charts (download URLs), links, and metadata; 404
 *  when unknown. The rich SongDetail shape — the client's download surface. */
export const songHandler: ServerHandler<typeof songRequestSchema, SongDetail> = async (
  ctx,
) => {
  if (!ctx.proteus)
    throw new InternalServerError("Proteus source not configured", {
      code: "proteus_not_configured",
    });

  const { songId } = ctx.data;
  const song = await songById(ctx.proteus, songId);
  if (!song) {
    throw new NotFoundError("Song not found", {
      code: "song_not_found",
      data: { songId },
    });
  }

  return { body: song };
};
