import type { SearchSong } from "@fretwork/contract";
import { InternalServerError, NotFoundError } from "@lindorm/errors";
import type { ServerHandler } from "../../../types/context.js";
import { songById } from "../queries/song-by-id.js";
import { songRequestSchema } from "../schemas/song-request.js";

/** `GET /v1/songs/:songId` — one song with its charts (download URLs), links, and metadata; 404
 *  when unknown. The rich SearchSong shape — the client's download surface. */
export const songHandler: ServerHandler<typeof songRequestSchema, SearchSong> = async (
  ctx,
) => {
  const proteus = ctx.proteus;
  if (!proteus)
    throw new InternalServerError("Proteus source not configured", {
      code: "proteus_not_configured",
    });

  const { songId } = ctx.data;
  const song = await songById(proteus, songId);
  if (!song) {
    throw new NotFoundError("Song not found", {
      code: "song_not_found",
      data: { songId },
    });
  }

  return { body: song };
};
