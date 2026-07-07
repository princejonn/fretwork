import type { SearchSong } from "@fretwork/contract";
import type { IProteusSession } from "@lindorm/proteus";
import { Song } from "../../../proteus/postgres/entities/index.js";
import { loadLookups, projectSongs } from "./project-songs.js";

/** One song by its lindorm `id`, projected to the full SearchSong shape (charts + download URLs +
 *  links). null when the id is unknown. Reuses the shared search projection (no chart filter → all
 *  charts). Songs are linked by id everywhere; `songKey` stays the identity for search/dedup. */
export const songById = async (
  source: IProteusSession,
  id: string,
): Promise<SearchSong | null> => {
  const song = await source.repository(Song).findOne({ id });
  if (!song) return null;
  const lk = await loadLookups(source);
  // detail view → include the full per-chart issue breakdown (search omits it for tightness)
  const [detail] = await projectSongs(source, [song], lk, null, true);
  return detail ?? null;
};
