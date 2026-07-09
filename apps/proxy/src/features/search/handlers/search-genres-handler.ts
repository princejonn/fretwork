import {
  dimensionSearchRequestSchema,
  type BrowseGenre,
  type GenresResponse,
} from "@fretwork/contract";
import { InternalServerError } from "@lindorm/errors";
import { Genre } from "../../../proteus/postgres/entities/index.js";
import type { ServerHandler } from "../../../types/context.js";
import { frag } from "../queries/project-songs.js";
import { relevanceOrder } from "../../../utils/relevance-order.js";
import { textMatchWhere } from "../../../utils/text-match-where.js";

/**
 * `POST /v1/search/genres` — relevance name-search over genres (exact → prefix → contains → fuzzy).
 * **Pure**: no settings/required filter (browse-only). Returns the `BrowseGenre` DTO.
 */
export const searchGenresHandler: ServerHandler<
  typeof dimensionSearchRequestSchema,
  GenresResponse
> = async (ctx) => {
  if (!ctx.db)
    throw new InternalServerError("Proteus source not configured", {
      code: "proteus_not_configured",
    });

  const { query, page, pageSize } = ctx.data;
  const [rows, total] = await ctx.db
    .queryBuilder(Genre)
    .whereRaw(frag(textMatchWhere(["t0.name"], query)))
    .orderByRaw(frag(relevanceOrder(["t0.name"], query, "t0.song_count DESC, t0.id ASC")))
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
      data: rows.map((genre): BrowseGenre => ({
        id: genre.id,
        name: genre.name,
        artUrl: genre.artUrl ?? null,
        songCount: genre.songCount,
        chartCount: genre.chartCount,
      })),
    },
  };
};
