import type { SongChartsResponse, SongDownload } from "@fretwork/contract";
import { songChartsRequestSchema } from "@fretwork/contract";
import { InternalServerError } from "@lindorm/errors";
import type { ServerHandler } from "../../../types/context.js";
import { songsByIds } from "../queries/songs-by-ids.js";

/** `POST /v1/songs/charts` — full charts (download URLs) for a batch of songs by id: the bulk-download
 *  read. Maps each full SongDetail to the tight {@link SongDownload} slice (id/name/artist + charts —
 *  the file-naming template + the per-user chart pick). Unknown ids are simply absent (no 404). */
export const songChartsHandler: ServerHandler<
  typeof songChartsRequestSchema,
  SongChartsResponse
> = async (ctx) => {
  if (!ctx.db)
    throw new InternalServerError("Proteus source not configured", {
      code: "proteus_not_configured",
    });

  const { ids } = ctx.data;
  const songs = await songsByIds(ctx.db, ids);

  const result: SongChartsResponse = songs.map((song): SongDownload => ({
    id: song.id,
    name: song.name,
    artist: song.artist,
    charts: song.charts,
  }));

  return { body: result };
};
