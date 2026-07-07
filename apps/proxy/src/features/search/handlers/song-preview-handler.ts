import type { SongPreviewResponse } from "@fretwork/contract";
import { InternalServerError, NotFoundError } from "@lindorm/errors";
import type { ServerHandler } from "../../../types/context.js";
import { songPreviewById } from "../queries/song-preview-by-id.js";
import { songRequestSchema } from "../schemas/song-request.js";

/** `GET /v1/songs/:songId/preview` — the lean payload the audio player needs to play + display a
 *  song's 30s preview; 404 when the song is unknown or has no preview. */
export const songPreviewHandler: ServerHandler<
  typeof songRequestSchema,
  SongPreviewResponse
> = async (ctx) => {
  const proteus = ctx.proteus;
  if (!proteus)
    throw new InternalServerError("Proteus source not configured", {
      code: "proteus_not_configured",
    });

  const { songId } = ctx.data;
  const preview = await songPreviewById(proteus, songId);
  if (!preview) {
    throw new NotFoundError("Song preview not found", {
      code: "song_preview_not_found",
      data: { songId },
    });
  }

  return { body: preview };
};
