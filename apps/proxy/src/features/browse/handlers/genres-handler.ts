import type { BrowseGenre, GenresResponse } from "@fretwork/contract";
import { InternalServerError } from "@lindorm/errors";
import { Genre } from "../../../proteus/postgres/entities/index.js";
import type { ServerHandler } from "../../../types/context.js";
import { genresRequestSchema } from "../schemas/genres-request.js";
import { buildOrder } from "../utils/build-order.js";
import { nameFilter } from "../utils/name-filter.js";
import { runRequiredDimensionQuery } from "../utils/required-filter.js";

// Raw ORDER BY expression for the required (filtered-count) path — counts are computed aliases.
const GENRE_ORDER_SQL: Record<string, string> = {
  chartCount: "chart_count",
  name: "d.name",
};
const orderExpr = (field: string, dir: "asc" | "desc"): string =>
  `${GENRE_ORDER_SQL[field] ?? "song_count"} ${dir === "asc" ? "ASC" : "DESC"}, d.id ASC`;

/**
 * `GET /v1/genres` — the genre browse list, ordered by songCount (default), chartCount, or name.
 * Optional `search` filters by name. With the opinionated `required*` filters it becomes a raw
 * JOIN+GROUP over the qualifying charts (accurate filtered counts + sort); otherwise a cached
 * denormalized read.
 */
export const genresHandler: ServerHandler<
  typeof genresRequestSchema,
  GenresResponse
> = async (ctx) => {
  if (!ctx.proteus)
    throw new InternalServerError("Proteus source not configured", {
      code: "proteus_not_configured",
    });

  const { page, pageSize, sort, search, requiredInstruments, requiredAuthors } = ctx.data;

  if (requiredInstruments.length > 0 || requiredAuthors.length > 0) {
    const term = sort[0] ?? { field: "songCount", dir: "desc" as const };
    const { rows, total } = await runRequiredDimensionQuery(ctx.proteus, {
      table: "Genre",
      songFk: "genre_id",
      columns: ["art_url"],
      counts: {
        song_count: "COUNT(DISTINCT s.id)",
        chart_count: "COUNT(DISTINCT c.id)",
      },
      orderBy: orderExpr(term.field, term.dir),
      nameSearch: search,
      requiredInstruments,
      requiredAuthors,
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

  const orderBy = buildOrder(sort);
  const criteria = search ? nameFilter(search) : {};
  const { data, ...pagination } = await ctx.proteus
    .repository(Genre)
    .findPaginated(criteria, { order: orderBy, page, pageSize });

  return {
    body: {
      ...pagination,
      data: data.map((genre) => ({
        id: genre.id,
        name: genre.name,
        artUrl: genre.artUrl ?? null,
        songCount: genre.songCount,
        chartCount: genre.chartCount,
      })),
    },
  };
};
