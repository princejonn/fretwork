import type { CatalogStats } from "@fretwork/contract";
import { InternalServerError } from "@lindorm/errors";
import {
  Album,
  Artist,
  Author,
  Chart,
  Genre,
  Setlist,
  Song,
} from "../../../proteus/postgres/entities/index.js";
import type { ServerHandler } from "../../../types/context.js";
import { statsRequestSchema } from "../schemas/stats-request.js";

/** `GET /v1/stats` — catalog totals (cached count reads). */
export const statsHandler: ServerHandler<
  typeof statsRequestSchema,
  CatalogStats
> = async (ctx) => {
  const proteus = ctx.proteus;
  if (!proteus)
    throw new InternalServerError("Proteus source not configured", {
      code: "proteus_not_configured",
    });

  const [songs, charts, authors, officialAuthors, artists, albums, genres, setlists] =
    await Promise.all([
      proteus.repository(Song).count({ chartCount: { $gt: 0 } }), // exclude orphan songs
      proteus.repository(Chart).count({}),
      proteus.repository(Author).count({}),
      proteus.repository(Author).count({ isOfficial: true }),
      proteus.repository(Artist).count({}),
      proteus.repository(Album).count({}),
      proteus.repository(Genre).count({}),
      proteus.repository(Setlist).count({}),
    ]);

  return {
    body: { songs, charts, authors, officialAuthors, artists, albums, genres, setlists },
  };
};
