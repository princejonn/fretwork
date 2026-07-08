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
  if (!ctx.db)
    throw new InternalServerError("Proteus source not configured", {
      code: "proteus_not_configured",
    });

  const [songs, charts, authors, officialAuthors, artists, albums, genres, setlists] =
    await Promise.all([
      ctx.db.repository(Song).count({ chartCount: { $gt: 0 } }), // exclude orphan songs
      ctx.db.repository(Chart).count({}),
      ctx.db.repository(Author).count({}),
      ctx.db.repository(Author).count({ isOfficial: true }),
      ctx.db.repository(Artist).count({}),
      ctx.db.repository(Album).count({}),
      ctx.db.repository(Genre).count({}),
      ctx.db.repository(Setlist).count({}),
    ]);

  return {
    body: { songs, charts, authors, officialAuthors, artists, albums, genres, setlists },
  };
};
