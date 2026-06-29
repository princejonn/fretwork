import { genresRequestSchema, type GenresResponse } from "@fretwork/contract";
import { Genre } from "../../proteus/postgres/entities/index.js";
import type { ServerHandler } from "../../types/context.js";

/**
 * `POST /v1/genres` — the genre browse list, ordered by songCount (default),
 * chartCount, or name.
 */
export const genresHandler: ServerHandler<typeof genresRequestSchema> = async (ctx) => {
  const proteus = ctx.proteus;
  if (!proteus) throw new Error("genres: proteus source not configured");

  const { page, pageSize, order, dir } = ctx.data;
  const orderBy = { [order]: dir === "asc" ? "ASC" : "DESC" } as Partial<
    Record<keyof Genre, "ASC" | "DESC">
  >;

  const { data, ...pagination } = await proteus
    .repository(Genre)
    .findPaginated({}, { order: orderBy, page, pageSize });

  const body: GenresResponse = {
    ...pagination,
    data: data.map((genre) => ({
      id: genre.id,
      name: genre.name,
      songCount: genre.songCount,
      chartCount: genre.chartCount,
    })),
  };
  return { body };
};
