import type { SongDetail } from "@fretwork/contract";
import type { IProteusSession } from "@lindorm/proteus";
import { Song } from "../../../proteus/postgres/entities/index.js";
import { loadLookups, projectSongs } from "./project-songs.js";

/** A batch of songs by their lindorm `id`s, projected to the full SongDetail shape (charts + download
 *  URLs + links) — the bulk-download read (`POST /v1/songs/charts`). Reuses the shared projection in
 *  `"detail"` mode (no chart filter → all charts). Unknown ids are simply absent from the result (the
 *  order follows the loaded rows, not the request). */
export const songsByIds = async (
  source: IProteusSession,
  ids: string[],
): Promise<SongDetail[]> => {
  const songs = await source.repository(Song).find({ id: { $in: ids } });
  if (songs.length === 0) return [];
  const lk = await loadLookups(source);
  return projectSongs(source, songs, lk, null, "detail");
};
