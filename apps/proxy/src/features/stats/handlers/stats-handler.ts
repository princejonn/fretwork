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
  if (!ctx.proteus)
    throw new InternalServerError("Proteus source not configured", {
      code: "proteus_not_configured",
    });

  const [songs, charts, authors, officialAuthors, artists, albums, genres, setlists] =
    await Promise.all([
      ctx.proteus.repository(Song).count({ chartCount: { $gt: 0 } }), // exclude orphan songs
      ctx.proteus.repository(Chart).count({}),
      ctx.proteus.repository(Author).count({}),
      ctx.proteus.repository(Author).count({ isOfficial: true }),
      ctx.proteus.repository(Artist).count({}),
      ctx.proteus.repository(Album).count({}),
      ctx.proteus.repository(Genre).count({}),
      ctx.proteus.repository(Setlist).count({}),
    ]);

  return {
    body: { songs, charts, authors, officialAuthors, artists, albums, genres, setlists },
  };
};
