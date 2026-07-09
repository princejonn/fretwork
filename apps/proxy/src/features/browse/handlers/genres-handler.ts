import type { BrowseGenre, GenresResponse } from "@fretwork/contract";
import { InternalServerError } from "@lindorm/errors";
import { Genre } from "../../../proteus/postgres/entities/index.js";
import type { ServerHandler } from "../../../types/context.js";
import { genresRequestSchema } from "../schemas/genres-request.js";
import { buildOrder } from "../utils/build-order.js";
import { runRequiredDimensionQuery } from "../utils/required-filter.js";
import { frag } from "../../search/queries/project-songs.js";
import { escapeLike } from "../../../utils/escape-like.js";
import { relevanceOrder } from "../../../utils/relevance-order.js";
import { textMatchWhere } from "../../../utils/text-match-where.js";

// Raw ORDER BY expression for the required (filtered-count) path — counts are computed aliases.
const GENRE_ORDER_SQL: Record<string, string> = {
  chartCount: "chart_count",
  name: "d.name",
};
const orderExpr = (field: string, dir: "asc" | "desc"): string =>
  `${GENRE_ORDER_SQL[field] ?? "song_count"} ${dir === "asc" ? "ASC" : "DESC"}, d.id ASC`;

// The order applied when no explicit sort is given and it isn't a relevance search (popularity first).
const DEFAULT_SORT = [{ field: "songCount", dir: "desc" as const }];

const toBrowseGenre = (genre: Genre): BrowseGenre => ({
  id: genre.id,
  name: genre.name,
  artUrl: genre.artUrl ?? null,
  songCount: genre.songCount,
  chartCount: genre.chartCount,
});

/**
 * `GET /v1/genres` — the genre browse list. Three name inputs, mutually exclusive:
 *   - `search` (free-text): fuzzy match, ranked by relevance when no explicit sort, else the sort.
 *   - `prefix` (the A–Z letter bar): a plain `name ILIKE 'x%'` filter, in the chosen/default order.
 *   - neither: the full list in the chosen (default songCount) order.
 * With the opinionated `required*` filters it becomes a raw JOIN+GROUP over the qualifying charts.
 */
export const genresHandler: ServerHandler<
  typeof genresRequestSchema,
  GenresResponse
> = async (ctx) => {
  if (!ctx.db)
    throw new InternalServerError("Proteus source not configured", {
      code: "proteus_not_configured",
    });

  const { page, pageSize, sort, search, prefix, requiredInstruments, requiredAuthors } =
    ctx.data;
  const query = (search ?? "").trim();
  const hasQuery = query.length > 0;
  // Rank by relevance only when searching without an explicit sort; an explicit sort orders the match.
  const rankByRelevance = hasQuery && sort.length === 0;

  if (requiredInstruments.length > 0 || requiredAuthors.length > 0) {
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
      relevanceQuery: rankByRelevance ? query : undefined,
      prefixSearch: prefix || undefined,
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

  if (hasQuery) {
    const base = ctx.db
      .queryBuilder(Genre)
      .whereRaw(frag(textMatchWhere(["t0.name"], query)));
    const ordered = rankByRelevance
      ? base.orderByRaw(
          frag(relevanceOrder(["t0.name"], query, "t0.song_count DESC, t0.id ASC")),
        )
      : base.orderBy(buildOrder(sort));
    const [rows, total] = await ordered
      .skip((page - 1) * pageSize)
      .take(pageSize)
      .getManyAndCount();
    return {
      body: {
        total,
        page,
        pageSize,
        totalPages: Math.ceil(total / pageSize),
        hasMore: page * pageSize < total,
        data: rows.map(toBrowseGenre),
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
