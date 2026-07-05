import type { BrowseArtist } from "@fretwork/contract";
import { InternalServerError, NotFoundError } from "@lindorm/errors";
import { Artist } from "../../../proteus/postgres/entities/index.js";
import type { ServerHandler } from "../../../types/context.js";
import { artUrl } from "../../../utils/media-url.js";
import { artistRequestSchema } from "../schemas/artist-request.js";

/** `GET /v1/artists/:artistId` — a single artist by id; 404 when unknown. */
export const artistHandler: ServerHandler<
  typeof artistRequestSchema,
  BrowseArtist
> = async (ctx) => {
  const proteus = ctx.proteus;
  if (!proteus)
    throw new InternalServerError("Proteus source not configured", {
      code: "proteus_not_configured",
    });

  const { artistId } = ctx.data;
  const artist = await proteus.repository(Artist).findOne({ id: artistId });
  if (!artist) {
    throw new NotFoundError("Artist not found", {
      code: "artist_not_found",
      data: { artistId },
    });
  }

  return {
    body: {
      id: artist.id,
      name: artist.name,
      artUrl: artUrl(artist.albumArtMd5),
      imageUrl: artist.artistImageUrl,
      songCount: artist.songCount,
      albumCount: artist.albumCount,
    },
  };
};
