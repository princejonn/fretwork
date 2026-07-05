import type { BrowseGenre } from "@fretwork/contract";
import { InternalServerError, NotFoundError } from "@lindorm/errors";
import { Genre } from "../../../proteus/postgres/entities/index.js";
import type { ServerHandler } from "../../../types/context.js";
import { artUrl } from "../../../utils/media-url.js";
import { genreRequestSchema } from "../schemas/genre-request.js";

/** `GET /v1/genres/:genreId` — a single genre by id; 404 when unknown. */
export const genreHandler: ServerHandler<typeof genreRequestSchema, BrowseGenre> = async (
  ctx,
) => {
  const proteus = ctx.proteus;
  if (!proteus)
    throw new InternalServerError("Proteus source not configured", {
      code: "proteus_not_configured",
    });

  const { genreId } = ctx.data;
  const genre = await proteus.repository(Genre).findOne({ id: genreId });
  if (!genre) {
    throw new NotFoundError("Genre not found", {
      code: "genre_not_found",
      data: { genreId },
    });
  }

  return {
    body: {
      id: genre.id,
      name: genre.name,
      artUrl: artUrl(genre.albumArtMd5),
      songCount: genre.songCount,
      chartCount: genre.chartCount,
    },
  };
};
