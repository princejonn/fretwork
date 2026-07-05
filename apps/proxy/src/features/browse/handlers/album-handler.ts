import type { BrowseAlbum } from "@fretwork/contract";
import { InternalServerError, NotFoundError } from "@lindorm/errors";
import { albumRequestSchema } from "../schemas/album-request.js";
import { Album } from "../../../proteus/postgres/entities/index.js";
import type { ServerHandler } from "../../../types/context.js";
import { artUrl } from "../../../utils/media-url.js";

/** `GET /v1/albums/:albumId` — a single album by id; 404 when unknown. */
export const albumHandler: ServerHandler<typeof albumRequestSchema, BrowseAlbum> = async (
  ctx,
) => {
  const proteus = ctx.proteus;
  if (!proteus)
    throw new InternalServerError("Proteus source not configured", {
      code: "proteus_not_configured",
    });

  const { albumId } = ctx.data;
  const album = await proteus.repository(Album).findOne({ id: albumId });
  if (!album) {
    throw new NotFoundError("Album not found", {
      code: "album_not_found",
      data: { albumId },
    });
  }

  return {
    body: {
      id: album.id,
      name: album.name,
      artistId: album.artistId,
      year: album.year,
      artUrl: artUrl(album.albumArtMd5),
      songCount: album.songCount,
    },
  };
};
