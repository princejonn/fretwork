import type { ArtistsResponse, BrowseArtist } from "@fretwork/contract";
import { buildOrder } from "../utils/build-order.js";
import { InternalServerError } from "@lindorm/errors";
import { nameFilter } from "../utils/name-filter.js";
import { artistsRequestSchema } from "../schemas/artists-request.js";
import { Artist } from "../../../proteus/postgres/entities/index.js";
import type { ServerHandler } from "../../../types/context.js";
import { runRequiredDimensionQuery } from "../utils/required-filter.js";

// Raw ORDER BY expression for the required (filtered-count) path — counts are computed aliases.
const ARTIST_ORDER_SQL: Record<string, string> = {
  albumCount: "album_count",
  name: "d.name",
};
const orderExpr = (field: string, dir: "asc" | "desc"): string =>
  `${ARTIST_ORDER_SQL[field] ?? "song_count"} ${dir === "asc" ? "ASC" : "DESC"}, d.id ASC`;

/**
 * `GET /v1/artists` — the artist browse list, ordered by a denormalized count
 * (default songCount) or name. Optional `search` filters by name (case-insensitive
 * contains). With the opinionated `required*` filters it becomes a raw JOIN+GROUP over
 * the qualifying charts (accurate filtered counts + sort); otherwise a cached read.
 */
export const artistsHandler: ServerHandler<
  typeof artistsRequestSchema,
  ArtistsResponse
> = async (ctx) => {
  if (!ctx.proteus)
    throw new InternalServerError("Proteus source not configured", {
      code: "proteus_not_configured",
    });

  const { page, pageSize, sort, search, requiredInstruments, requiredAuthors } = ctx.data;

  if (requiredInstruments.length > 0 || requiredAuthors.length > 0) {
    const term = sort[0] ?? { field: "songCount", dir: "desc" as const };
    const { rows, total } = await runRequiredDimensionQuery(ctx.proteus, {
      table: "Artist",
      songFk: "artist_id",
      columns: ["art_url", "artist_image_url"],
      counts: {
        song_count: "COUNT(DISTINCT s.id)",
        album_count: "COUNT(DISTINCT s.album_id)",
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
        data: rows.map((r): BrowseArtist => ({
          id: r.id as string,
          name: r.name as string,
          artUrl: (r.art_url as string | null) ?? null,
          imageUrl: (r.artist_image_url as string | null) ?? null,
          songCount: Number(r.song_count),
          albumCount: Number(r.album_count),
        })),
      },
    };
  }

  const orderBy = buildOrder(sort);
  const criteria = search ? nameFilter(search) : {};

  const { data, ...pagination } = await ctx.proteus
    .repository(Artist)
    .findPaginated(criteria, { order: orderBy, page, pageSize });

  return {
    body: {
      ...pagination,
      data: data.map((artist) => ({
        id: artist.id,
        name: artist.name,
        artUrl: artist.artUrl ?? null,
        imageUrl: artist.artistImageUrl,
        songCount: artist.songCount,
        albumCount: artist.albumCount,
      })),
    },
  };
};
