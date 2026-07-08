import type { BrowseSetlist, SetlistsResponse } from "@fretwork/contract";
import { buildOrder } from "../utils/build-order.js";
import { InternalServerError } from "@lindorm/errors";
import {
  Setlist,
  SetlistCategory,
  SetlistRole,
} from "../../../proteus/postgres/entities/index.js";
import type { ServerHandler } from "../../../types/context.js";
import { nameFilter } from "../utils/name-filter.js";
import { fetchCoverTiles } from "../utils/setlist-cover-tiles.js";
import {
  setlistSeries,
  seriesRank,
  type SetlistSeries,
} from "../utils/setlist-series.js";
import { setlistsRequestSchema } from "../schemas/setlists-request.js";

/**
 * `GET /v1/setlists` — the top-level setlist browse list (parents + standalone
 * leaves; children are excluded — they hang off the detail endpoint). A direct
 * paginated repository read (cached), ordered by displayOrder/songCount/name.
 * Optional `search` filters by name. categoryId/roleId FKs resolve to wire keys.
 */
export const setlistsHandler: ServerHandler<
  typeof setlistsRequestSchema,
  SetlistsResponse
> = async (ctx) => {
  const proteus = ctx.proteus;
  if (!proteus)
    throw new InternalServerError("Proteus source not configured", {
      code: "proteus_not_configured",
    });

  const { page, pageSize, sort, search, category } = ctx.data;
  const orderBy = buildOrder(sort);

  const [categories, roles] = await Promise.all([
    proteus.repository(SetlistCategory).find({}),
    proteus.repository(SetlistRole).find({}),
  ]);
  const categoryKey = new Map(categories.map((c) => [c.id, c.key]));
  const categoryIdByKey = new Map(categories.map((c) => [c.key, c.id]));
  const roleKey = new Map(roles.map((r) => [r.id, r.key]));
  const festivalId = categoryIdByKey.get("festival") ?? null;

  // Top-level, never-empty. Scoped to one category when asked (festival page); otherwise the default
  // browse excludes festival (it has its own page).
  const criteria = {
    parentId: null,
    songCount: { $gt: 0 },
    ...(category
      ? { categoryId: categoryIdByKey.get(category) ?? "__none__" }
      : festivalId
        ? { categoryId: { $neq: festivalId } }
        : {}),
    ...(search ? nameFilter(search) : {}),
  };

  const { data, ...pagination } = await proteus
    .repository(Setlist)
    .findPaginated(criteria, { order: orderBy, page, pageSize });

  // Collage tiles for the coverless (non-box-art) setlists on this page.
  const tiles = await fetchCoverTiles(
    proteus,
    data.filter((s) => !s.artUrl).map((s) => s.id),
  );

  // Group by franchise series (Guitar Hero → Rock Band → Other → Community), keeping displayOrder
  // within each — a stable sort over the already-displayOrder-ordered page.
  const items = data
    .map((setlist): BrowseSetlist => {
      const cat = categoryKey.get(setlist.categoryId) ?? "unknown";
      return {
        id: setlist.id,
        slug: setlist.slug,
        name: setlist.name,
        category: cat,
        series: setlistSeries(cat, setlist.name),
        role: setlist.roleId ? (roleKey.get(setlist.roleId) ?? null) : null,
        artUrl: setlist.artUrl,
        coverTiles: tiles.get(setlist.id) ?? [],
        songCount: setlist.songCount,
        childCount: setlist.childCount,
      };
    })
    .sort(
      (a, b) =>
        seriesRank(a.series as SetlistSeries | null) -
        seriesRank(b.series as SetlistSeries | null),
    );

  return { body: { ...pagination, data: items } };
};
