import type { Paginated, SearchRequest, SearchSong } from "@fretwork/contract";
import type { IProteusSession } from "@lindorm/proteus";
import { Song } from "../../../proteus/postgres/entities/index.js";
import { buildAuthorFragment } from "./author-fragment.js";
import { buildChartFragment, songExistsFragment } from "./chart-fragment.js";
import { frag, loadLookups, projectSongs } from "./project-songs.js";
import { resolveSongOrder } from "./request-support.js";
import { buildSetlistFragment } from "./setlist-fragment.js";
import { buildSongWhere } from "./song-where.js";
import { relevanceOrder } from "../../../utils/relevance-order.js";
import { textMatchWhere } from "../../../utils/text-match-where.js";

// The song columns a relevance search matches + ranks on (queryBuilder aliases Song as `t0`). Name
// ranks above artist — a song-name hit beats an artist-name hit.
const RELEVANCE_COLUMNS = ["t0.name", "t0.artist_credit"];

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
  const query = req.query ?? "";
  // Relevance mode: no explicit field sort + a query → fuzzy-match the query and rank by relevance
  // (exact → prefix → contains → fuzzy). Otherwise the plain substring where + the resolved
  // field/popularity order (empty sort with no query stays chartCount DESC).
  const relevance = req.sort.length === 0 && query.length > 0;

  const lk = await loadLookups(source);
  const chartKeys = {
    instrument: lk.instrumentKeyToId,
    drumType: lk.drumTypeKeyToId,
    difficulty: lk.difficultyKeyToId,
  };

  // Song page: song-level predicate + a chart-level EXISTS (when chart filters apply).
  let songQb = source
    .queryBuilder(Song)
    .where(buildSongWhere(req, { skipQuery: relevance }));
  if (relevance) songQb = songQb.whereRaw(frag(textMatchWhere(RELEVANCE_COLUMNS, query)));
  const songChartFilter = buildChartFragment(req, chartKeys, "c");
  if (songChartFilter)
    songQb = songQb.whereRaw(frag(songExistsFragment(songChartFilter)));
  const authorFrag = buildAuthorFragment(req);
  if (authorFrag) songQb = songQb.whereRaw(frag(authorFrag));
  const setlistFrag = buildSetlistFragment(
    req,
    lk.setlistNodes,
    lk.setlistChildren,
    lk.setlistRoleKeyToId,
  );
  if (setlistFrag) songQb = songQb.whereRaw(frag(setlistFrag));

  const ordered = relevance
    ? songQb.orderByRaw(
        frag(relevanceOrder(RELEVANCE_COLUMNS, query, "t0.chart_count DESC, t0.id ASC")),
      )
    : songQb.orderBy(resolveSongOrder(req));

  const [songs, total] = await ordered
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
