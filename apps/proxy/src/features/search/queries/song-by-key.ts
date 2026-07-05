import type { SearchSong } from "@fretwork/contract";
import type { IProteusSession } from "@lindorm/proteus";
import { Song } from "../../../proteus/postgres/entities/index.js";
import { loadLookups, projectSongs } from "./project-songs.js";

/** One song by its `songKey`, projected to the full SearchSong shape (charts + download URLs + links).
 *  null when the key is unknown. Reuses the shared search projection (no chart filter → all charts). */
export const songByKey = async (
  source: IProteusSession,
  songKey: string,
): Promise<SearchSong | null> => {
  const song = await source.repository(Song).findOne({ songKey });
  if (!song) return null;
  const lk = await loadLookups(source);
  // detail view → include the full per-chart issue breakdown (search omits it for tightness)
  const [detail] = await projectSongs(source, [song], lk, null, true);
  return detail ?? null;
};
