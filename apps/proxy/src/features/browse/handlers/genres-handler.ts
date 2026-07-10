import type { BrowseGenre, GenresResponse } from "@fretwork/contract";
import { InternalServerError } from "@lindorm/errors";
import { Genre } from "../../../proteus/postgres/entities/index.js";
import type { ServerHandler } from "../../../types/context.js";
import { genresRequestSchema } from "../schemas/genres-request.js";
import { buildOrder } from "../utils/build-order.js";
import { runRequiredDimensionQuery } from "../utils/required-filter.js";
import { escapeLike } from "../../../utils/escape-like.js";

// Raw ORDER BY expression for the required (filtered-count) path — counts are computed aliases.
const GENRE_ORDER_SQL: Record<string, string> = {
  chartCount: "chart_count",
  name: "d.name",
};
const orderExpr = (field: string, dir: "asc" | "desc"): string =>
  `${GENRE_ORDER_SQL[field] ?? "song_count"} ${dir === "asc" ? "ASC" : "DESC"}, d.id ASC`;

// The order applied when no explicit sort is given (popularity first).
const DEFAULT_SORT = [{ field: "songCount", dir: "desc" as const }];

const toBrowseGenre = (genre: Genre): BrowseGenre => ({
  id: genre.id,
  name: genre.name,
  artUrl: genre.artUrl ?? null,
  songCount: genre.songCount,
  chartCount: genre.chartCount,
});

/**
 * `GET /v1/genres` — the genre browse list. `prefix` (the A–Z letter bar) filters by `name ILIKE
 * 'x%'`; otherwise the full list, in the chosen (default songCount) order. Free-text search lives on
 * `POST /v1/search/genres`, not here. With the opinionated `required*` filters it becomes a raw
 * JOIN+GROUP over the qualifying charts.
 */
export const genresHandler: ServerHandler<
  typeof genresRequestSchema,
  GenresResponse
> = async (ctx) => {
  if (!ctx.db)
    throw new InternalServerError("Proteus source not configured", {
      code: "proteus_not_configured",
    });

  const {
    page,
    pageSize,
    sort,
    prefix,
    requiredInstruments,
    requiredAuthors,
    requiredDifficulties,
  } = ctx.data;

  if (
    requiredInstruments.length > 0 ||
    requiredAuthors.length > 0 ||
    requiredDifficulties.length > 0
  ) {
    const term = sort[0] ?? { field: "songCount", dir: "desc" as const };
    const { rows, total } = await runRequiredDimensionQuery(ctx.db, {
      table: "Genre",
      songFk: "genre_id",
      columns: ["art_url"],
      counts: {
        song_count: "COUNT(DISTINCT s.id)",
        chart_count: "COUNT(DISTINCT c.id)",
      },
      orderBy: orderExpr(term.field, term.dir),
      prefixSearch: prefix || undefined,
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

  const orderBy = buildOrder(sort.length ? sort : DEFAULT_SORT);
  const criteria = prefix ? { name: { $ilike: `${escapeLike(prefix)}%` } } : {};
  const { data, ...pagination } = await ctx.db
    .repository(Genre)
    .findPaginated(criteria, { order: orderBy, page, pageSize });

  return {
    body: { ...pagination, data: data.map(toBrowseGenre) },
  };
};
