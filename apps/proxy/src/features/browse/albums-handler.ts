import { albumsRequestSchema, type AlbumsResponse } from "@fretwork/contract";
import { Album } from "../../proteus/postgres/entities/index.js";
import type { ServerHandler } from "../../types/context.js";

/**
 * `POST /v1/albums` — the album browse list, optionally narrowed to one artist
 * (`artistId`), ordered by songCount (default), year, or name.
 */
export const albumsHandler: ServerHandler<typeof albumsRequestSchema> = async (ctx) => {
  const proteus = ctx.proteus;
  if (!proteus) throw new Error("albums: proteus source not configured");

  const { page, pageSize, order, dir, artistId } = ctx.data;
  const orderBy = { [order]: dir === "asc" ? "ASC" : "DESC" } as Partial<
    Record<keyof Album, "ASC" | "DESC">
  >;
  const criteria = artistId ? { artistId } : {};

  const { data, ...pagination } = await proteus
    .repository(Album)
    .findPaginated(criteria, { order: orderBy, page, pageSize });

  const body: AlbumsResponse = {
    ...pagination,
    data: data.map((album) => ({
      id: album.id,
      name: album.name,
      artistId: album.artistId,
      year: album.year,
      albumArtMd5: album.albumArtMd5,
      songCount: album.songCount,
    })),
  };
  return { body };
};
