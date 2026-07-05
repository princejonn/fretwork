import type { AlbumsResponse } from "@fretwork/contract";
import { InternalServerError } from "@lindorm/errors";
import { escapeLike } from "../escape-like.js";
import { albumsRequestSchema } from "../schemas/albums-request.js";
import { Album } from "../../../proteus/postgres/entities/index.js";
import type { ServerHandler } from "../../../types/context.js";
import { artUrl } from "../../../utils/media-url.js";

/**
 * The album browse list, ordered by songCount (default), year, or name. Serves
 * both `GET /v1/albums` (global) and `GET /v1/artists/:artistId/albums` — the
 * latter narrows by the `artistId` path param. Optional `search` filters by name.
 */
export const albumsHandler: ServerHandler<
  typeof albumsRequestSchema,
  AlbumsResponse
> = async (ctx) => {
  const proteus = ctx.proteus;
  if (!proteus)
    throw new InternalServerError("Proteus source not configured", {
      code: "proteus_not_configured",
    });

  const { page, pageSize, order, dir, artistId, search } = ctx.data;
  const orderBy = { [order]: dir === "asc" ? "ASC" : "DESC", id: "ASC" } as Partial<
    Record<keyof Album, "ASC" | "DESC">
  >;
  const criteria = {
    ...(artistId ? { artistId } : {}),
    ...(search ? { name: { $ilike: `%${escapeLike(search)}%` } } : {}),
  };

  const { data, ...pagination } = await proteus
    .repository(Album)
    .findPaginated(criteria, { order: orderBy, page, pageSize });

  return {
    body: {
      ...pagination,
      data: data.map((album) => ({
        id: album.id,
        name: album.name,
        artistId: album.artistId,
        year: album.year,
        artUrl: artUrl(album.albumArtMd5),
        songCount: album.songCount,
      })),
    },
  };
};
