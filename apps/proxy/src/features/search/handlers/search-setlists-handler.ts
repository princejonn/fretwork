import {
  dimensionSearchRequestSchema,
  type BrowseSetlist,
  type SetlistsResponse,
} from "@fretwork/contract";
import { InternalServerError } from "@lindorm/errors";
import {
  Setlist,
  SetlistCategory,
  SetlistRole,
} from "../../../proteus/postgres/entities/index.js";
import type { ServerHandler } from "../../../types/context.js";
import { fetchCoverTiles } from "../../../utils/setlist-cover-tiles.js";
import { setlistSeries } from "../../browse/utils/setlist-series.js";
import { frag } from "../queries/project-songs.js";
import { relevanceOrder } from "../../../utils/relevance-order.js";
import { textMatchWhere } from "../../../utils/text-match-where.js";

/**
 * `POST /v1/search/setlists` — relevance name-search over setlists (exact → prefix → contains → fuzzy).
 * **Pure**: no settings filter. Top-level setlists only (no children, `songCount > 0`), relevance-
 * ordered. `series` IS computed (so the client can split official-first / community-underneath like the
 * browse page). Returns the `BrowseSetlist` DTO, with a collage tile for the coverless ones.
 */
export const searchSetlistsHandler: ServerHandler<
  typeof dimensionSearchRequestSchema,
  SetlistsResponse
> = async (ctx) => {
  if (!ctx.db)
    throw new InternalServerError("Proteus source not configured", {
      code: "proteus_not_configured",
    });

  const { query, page, pageSize } = ctx.data;

  const [categories, roles] = await Promise.all([
    ctx.db.repository(SetlistCategory).find({}),
    ctx.db.repository(SetlistRole).find({}),
  ]);
  const categoryKey = new Map(categories.map((c) => [c.id, c.key]));
  const roleKey = new Map(roles.map((r) => [r.id, r.key]));

  const [data, total] = await ctx.db
    .queryBuilder(Setlist)
    .where({ parentId: null, songCount: { $gt: 0 } })
    .whereRaw(frag(textMatchWhere(["t0.name"], query)))
    .orderByRaw(frag(relevanceOrder(["t0.name"], query, "t0.song_count DESC, t0.id ASC")))
    .skip((page - 1) * pageSize)
    .take(pageSize)
    .getManyAndCount();

  const tiles = await fetchCoverTiles(
    ctx.db,
    data.filter((s) => !s.artUrl).map((s) => s.id),
  );

  return {
    body: {
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
      hasMore: page * pageSize < total,
      data: data.map((setlist): BrowseSetlist => {
        const category = categoryKey.get(setlist.categoryId) ?? "unknown";
        return {
          id: setlist.id,
          slug: setlist.slug,
          name: setlist.name,
          category,
          series: setlistSeries(category, setlist.name),
          role: setlist.roleId ? (roleKey.get(setlist.roleId) ?? null) : null,
          artUrl: setlist.artUrl,
          coverTiles: tiles.get(setlist.id) ?? [],
          songCount: setlist.songCount,
          childCount: setlist.childCount,
        };
      }),
    },
  };
};
