import type { BrowseSetlist, SetlistsResponse } from "@fretwork/contract";
import { InternalServerError } from "@lindorm/errors";
import {
  Setlist,
  SetlistCategory,
  SetlistRole,
} from "../../../proteus/postgres/entities/index.js";
import type { ServerHandler } from "../../../types/context.js";
import { escapeLike } from "../escape-like.js";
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

  const { page, pageSize, dir, order, search } = ctx.data;
  const orderBy = { [order]: dir === "asc" ? "ASC" : "DESC", id: "ASC" } as Partial<
    Record<keyof Setlist, "ASC" | "DESC">
  >;
  const criteria = {
    parentId: null,
    ...(search ? { name: { $ilike: `%${escapeLike(search)}%` } } : {}),
  };

  const [categories, roles] = await Promise.all([
    proteus.repository(SetlistCategory).find({}),
    proteus.repository(SetlistRole).find({}),
  ]);
  const categoryKey = new Map(categories.map((c) => [c.id, c.key]));
  const roleKey = new Map(roles.map((r) => [r.id, r.key]));

  const { data, ...pagination } = await proteus
    .repository(Setlist)
    .findPaginated(criteria, { order: orderBy, page, pageSize });

  return {
    body: {
      ...pagination,
      data: data.map((setlist): BrowseSetlist => ({
        id: setlist.id,
        slug: setlist.slug,
        name: setlist.name,
        category: categoryKey.get(setlist.categoryId) ?? "unknown",
        role: setlist.roleId ? (roleKey.get(setlist.roleId) ?? null) : null,
        songCount: setlist.songCount,
        childCount: setlist.childCount,
      })),
    },
  };
};
