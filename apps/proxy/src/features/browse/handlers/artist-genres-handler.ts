import type { BrowseGenre, GenresResponse } from "@fretwork/contract";
import { InternalServerError } from "@lindorm/errors";
import { artistGenresRequestSchema } from "../schemas/artist-genres-request.js";
import { Genre, GenreArtist } from "../../../proteus/postgres/entities/index.js";
import type { ServerHandler } from "../../../types/context.js";
import { runRequiredDimensionQuery } from "../utils/required-filter.js";

/**
 * `GET /v1/artists/:artistId/genres` — genres this artist has songs in, ordered
 * by the artist-scoped song count (from the GenreArtist junction). Hydrates the
 * genre name (+ global chartCount) with one batched, cached `find`. With the
 * opinionated `required*` filters it drops to a raw JOIN+GROUP scoped to this artist
 * over the qualifying charts (accurate filtered counts + sort).
 */
export const artistGenresHandler: ServerHandler<
  typeof artistGenresRequestSchema,
  GenresResponse
> = async (ctx) => {
  if (!ctx.db)
    throw new InternalServerError("Proteus source not configured", {
      code: "proteus_not_configured",
    });

  const {
    artistId,
    page,
    pageSize,
    dir,
    requiredInstruments,
    requiredAuthors,
    requiredDifficulties,
  } = ctx.data;

  if (
    requiredInstruments.length > 0 ||
    requiredAuthors.length > 0 ||
    requiredDifficulties.length > 0
  ) {
    const { rows, total } = await runRequiredDimensionQuery(ctx.db, {
      table: "genre",
      songFk: "genre_id",
      columns: ["art_url"],
      counts: {
        song_count: "COUNT(DISTINCT s.id)",
        chart_count: "COUNT(DISTINCT c.id)",
      },
      orderBy: `song_count ${dir === "asc" ? "ASC" : "DESC"}, d.id ASC`,
      scope: { column: "artist_id", value: artistId, on: "s" },
      requiredInstruments,
      requiredAuthors,
      requiredDifficulties,
      page,
      pageSize,
    });
    return {
      body: {
        total,
        page,
        pageSize,
        totalPages: Math.ceil(total / pageSize),
        hasMore: page * pageSize < total,
        data: rows.map((r): BrowseGenre => ({
          id: r.id as string,
          name: r.name as string,
          artUrl: (r.art_url as string | null) ?? null,
          songCount: Number(r.song_count),
          chartCount: Number(r.chart_count),
        })),
      },
    };
  }

  const { data: links, ...pagination } = await ctx.db
    .repository(GenreArtist)
    .findPaginated(
      { artistId },
      { order: { songCount: dir === "asc" ? "ASC" : "DESC", id: "ASC" }, page, pageSize },
    );

  const genres = links.length
    ? await ctx.db.repository(Genre).find({ id: { $in: links.map((l) => l.genreId) } })
    : [];
  const byId = new Map(genres.map((g) => [g.id, g]));

  return {
    body: {
      ...pagination,
      data: links.map((link) => {
        const genre = byId.get(link.genreId);
        return {
          id: link.genreId,
          name: genre?.name ?? "",
          artUrl: genre?.artUrl ?? null,
          songCount: link.songCount, // artist-scoped
          chartCount: genre?.chartCount ?? 0, // global
        };
      }),
    },
  };
};
