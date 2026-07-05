import type { ArtistsResponse } from "@fretwork/contract";
import { InternalServerError } from "@lindorm/errors";
import { escapeLike } from "../escape-like.js";
import { artistsRequestSchema } from "../schemas/artists-request.js";
import { Artist } from "../../../proteus/postgres/entities/index.js";
import type { ServerHandler } from "../../../types/context.js";
import { artUrl } from "../../../utils/media-url.js";

/**
 * `GET /v1/artists` — the artist browse list, ordered by a denormalized count
 * (default songCount) or name. Optional `search` filters by name (case-insensitive
 * contains). Projects to lightweight DTOs; pagination metadata passes through.
 */
export const artistsHandler: ServerHandler<
  typeof artistsRequestSchema,
  ArtistsResponse
> = async (ctx) => {
  const proteus = ctx.proteus;
  if (!proteus)
    throw new InternalServerError("Proteus source not configured", {
      code: "proteus_not_configured",
    });

  const { page, pageSize, order, dir, search } = ctx.data;
  const orderBy = { [order]: dir === "asc" ? "ASC" : "DESC", id: "ASC" } as Partial<
    Record<keyof Artist, "ASC" | "DESC">
  >;
  const criteria = search ? { name: { $ilike: `%${escapeLike(search)}%` } } : {};

  const { data, ...pagination } = await proteus
    .repository(Artist)
    .findPaginated(criteria, { order: orderBy, page, pageSize });

  return {
    body: {
      ...pagination,
      data: data.map((artist) => ({
        id: artist.id,
        name: artist.name,
        artUrl: artUrl(artist.albumArtMd5),
        imageUrl: artist.artistImageUrl,
        songCount: artist.songCount,
        albumCount: artist.albumCount,
      })),
    },
  };
};
