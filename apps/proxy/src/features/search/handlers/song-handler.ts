import type { SearchSong } from "@fretwork/contract";
import { InternalServerError, NotFoundError } from "@lindorm/errors";
import type { ServerHandler } from "../../../types/context.js";
import { songByKey } from "../queries/song-by-key.js";
import { songRequestSchema } from "../schemas/song-request.js";

/** `GET /v1/songs/:songKey` — one song with its charts (download URLs), links, and metadata; 404
 *  when unknown. The rich SearchSong shape — the client's download surface. */
export const songHandler: ServerHandler<typeof songRequestSchema, SearchSong> = async (
  ctx,
) => {
  const proteus = ctx.proteus;
  if (!proteus)
    throw new InternalServerError("Proteus source not configured", {
      code: "proteus_not_configured",
    });

  const { songKey } = ctx.data;
  const song = await songByKey(proteus, songKey);
  if (!song) {
    throw new NotFoundError("Song not found", {
      code: "song_not_found",
      data: { songKey },
    });
  }

  return { body: song };
};
