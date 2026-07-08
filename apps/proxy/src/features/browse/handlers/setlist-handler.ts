import type { SetlistChild, SetlistDetail } from "@fretwork/contract";
import { InternalServerError, NotFoundError } from "@lindorm/errors";
import {
  Setlist,
  SetlistCategory,
  SetlistRole,
} from "../../../proteus/postgres/entities/index.js";
import type { ServerHandler } from "../../../types/context.js";
import { fetchCoverTiles } from "../utils/setlist-cover-tiles.js";
import { setlistSeries } from "../utils/setlist-series.js";
import { setlistRequestSchema } from "../schemas/setlist-request.js";

/**
 * `GET /v1/setlists/:setlistId` — one setlist plus its children (the role
 * sub-lists, ordered by displayOrder; empty for a child/leaf). Gives the client
 * the ids + roles it passes to the search `setlists` filter. 404 when unknown.
 */
export const setlistHandler: ServerHandler<
  typeof setlistRequestSchema,
  SetlistDetail
> = async (ctx) => {
  const proteus = ctx.proteus;
  if (!proteus)
    throw new InternalServerError("Proteus source not configured", {
      code: "proteus_not_configured",
    });

  const { setlistId } = ctx.data;
  const setlist = await proteus.repository(Setlist).findOne({ id: setlistId });
  if (!setlist) {
    throw new NotFoundError("Setlist not found", {
      code: "setlist_not_found",
      data: { setlistId },
    });
  }

  const [categories, roles, children] = await Promise.all([
    proteus.repository(SetlistCategory).find({}),
    proteus.repository(SetlistRole).find({}),
    proteus
      .repository(Setlist)
      .find({ parentId: setlist.id }, { order: { displayOrder: "ASC", id: "ASC" } }),
  ]);
  const categoryKey = new Map(categories.map((c) => [c.id, c.key]));
  const roleKey = new Map(roles.map((r) => [r.id, r.key]));
  const roleRank = new Map(roles.map((r) => [r.id, r.displayOrder]));
  const roleOf = (id: string | null): string | null =>
    id ? (roleKey.get(id) ?? null) : null;
  const category = categoryKey.get(setlist.categoryId) ?? "unknown";

  // Children are the role sub-lists — order them by role rank (official → … → track), the section
  // order the parent detail renders.
  children.sort(
    (a, b) =>
      (a.roleId ? (roleRank.get(a.roleId) ?? 0) : 0) -
      (b.roleId ? (roleRank.get(b.roleId) ?? 0) : 0),
  );

  // Collage tiles for the detail header, only when there's no curated box art.
  const tiles = setlist.artUrl
    ? []
    : ((await fetchCoverTiles(proteus, [setlist.id])).get(setlist.id) ?? []);

  return {
    body: {
      id: setlist.id,
      slug: setlist.slug,
      name: setlist.name,
      category,
      series: setlistSeries(category, setlist.name),
      role: roleOf(setlist.roleId),
      artUrl: setlist.artUrl,
      coverTiles: tiles,
      songCount: setlist.songCount,
      childCount: setlist.childCount,
      children: children.map((child): SetlistChild => ({
        id: child.id,
        slug: child.slug,
        name: child.name,
        role: roleOf(child.roleId),
        songCount: child.songCount,
      })),
    },
  };
};
