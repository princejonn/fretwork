import type { AlbumsResponse } from "@fretwork/contract";
import { InternalServerError } from "@lindorm/errors";
import { uniq } from "@lindorm/utils";
import { buildOrder } from "../utils/build-order.js";
import { nameFilter } from "../utils/name-filter.js";
import { albumsRequestSchema } from "../schemas/albums-request.js";
import { Album, Artist } from "../../../proteus/postgres/entities/index.js";
import type { ServerHandler } from "../../../types/context.js";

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

  const { page, pageSize, sort, artistId, search } = ctx.data;
  const orderBy = buildOrder(sort);
  const criteria = {
    ...(artistId ? { artistId } : {}),
    ...(search ? nameFilter(search) : {}),
  };

  const { data, ...pagination } = await proteus
    .repository(Album)
    .findPaginated(criteria, { order: orderBy, page, pageSize });

  // Batch-load the artist names for this page (album cards + breadcrumb link).
  const artistIds = uniq(data.map((album) => album.artistId));
  const artists = artistIds.length
    ? await proteus.repository(Artist).find({ id: { $in: artistIds } })
    : [];
  const artistName = new Map(artists.map((artist) => [artist.id, artist.name]));

  return {
    body: {
      ...pagination,
      data: data.map((album) => ({
        id: album.id,
        name: album.name,
        artist: artistName.get(album.artistId) ?? "",
        artistId: album.artistId,
        year: album.year,
        artUrl: album.artUrl,
        songCount: album.songCount,
      })),
    },
  };
};
