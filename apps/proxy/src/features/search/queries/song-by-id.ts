import type { SongDetail } from "@fretwork/contract";
import type { IProteusSession } from "@lindorm/proteus";
import { Song } from "../../../proteus/postgres/entities/index.js";
import { loadLookups, projectSongs } from "./project-songs.js";

/** One song by its lindorm `id`, projected to the full SongDetail shape (charts + download URLs +
 *  links). null when the id is unknown. Reuses the shared projection in `"detail"` mode (no chart
 *  filter → all charts, full issue breakdown). Songs are linked by id everywhere; `songKey` stays the
 *  identity for search/dedup. */
export const songById = async (
  source: IProteusSession,
  id: string,
): Promise<SongDetail | null> => {
  const song = await source.repository(Song).findOne({ id });
  if (!song) return null;
  const lk = await loadLookups(source);
  const [detail] = await projectSongs(source, [song], lk, null, "detail");
  return detail ?? null;
};
