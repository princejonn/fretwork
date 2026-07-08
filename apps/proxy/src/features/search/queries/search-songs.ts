import type { Paginated, SearchRequest, SearchSong } from "@fretwork/contract";
import type { IProteusSession } from "@lindorm/proteus";
import { Song } from "../../../proteus/postgres/entities/index.js";
import { buildChartFragment, songExistsFragment } from "./chart-fragment.js";
import { frag, loadLookups, projectSongs } from "./project-songs.js";
import { buildRelatedTextFragment } from "./related-text-fragment.js";
import { resolveSongOrder } from "./request-support.js";
import { buildSetlistFragment } from "./setlist-fragment.js";
import { buildSongWhere } from "./song-where.js";

/**
 * The unified search over Songs, projected to SearchSong with nested charts. queryBuilder selects
 * the Song page — a song-level predicate (text/query) plus a chart-level EXISTS (instruments/flags/
 * ranges/…) — then `projectSongs` batch-loads + assembles the page. When a chart filter is active it
 * is passed through so `charts[]` + `chartCount` reflect only the matching charts.
 */
export const searchSongs = async (
  source: IProteusSession,
  req: SearchRequest,
): Promise<Paginated<SearchSong>> => {
  const { page, pageSize } = req;
  const order = resolveSongOrder(req) as Partial<Record<keyof Song, "ASC" | "DESC">>;

  const lk = await loadLookups(source);
  const chartKeys = {
    instrument: lk.instrumentKeyToId,
    drumType: lk.drumTypeKeyToId,
    difficulty: lk.difficultyKeyToId,
  };

  // Song page: song-level predicate + a chart-level EXISTS (when chart filters apply).
  let songQb = source.queryBuilder(Song).where(buildSongWhere(req));
  const songChartFilter = buildChartFragment(req, chartKeys, "c");
  if (songChartFilter)
    songQb = songQb.whereRaw(frag(songExistsFragment(songChartFilter)));
  const relatedText = buildRelatedTextFragment(req);
  if (relatedText) songQb = songQb.whereRaw(frag(relatedText));
  const setlistFrag = buildSetlistFragment(
    req,
    lk.setlistNodes,
    lk.setlistChildren,
    lk.setlistRoleKeyToId,
  );
  if (setlistFrag) songQb = songQb.whereRaw(frag(setlistFrag));

  const [songs, total] = await songQb
    .orderBy(order)
    .skip((page - 1) * pageSize)
    .take(pageSize)
    .getManyAndCount();

  const totalPages = Math.ceil(total / pageSize);
  if (songs.length === 0) {
    return { data: [], total, page, pageSize, totalPages, hasMore: false };
  }

  // When a chart filter is active, attach only the matching charts (t0 alias).
  const chartMatchFilter = buildChartFragment(req, chartKeys, "t0") ?? null;
  const data = await projectSongs(source, songs, lk, chartMatchFilter, "search");

  return { data, total, page, pageSize, totalPages, hasMore: page * pageSize < total };
};
