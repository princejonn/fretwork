import type { ArtistsResponse, BrowseArtist } from "@fretwork/contract";
import { buildOrder } from "../utils/build-order.js";
import { InternalServerError } from "@lindorm/errors";
import { artistsRequestSchema } from "../schemas/artists-request.js";
import { Artist } from "../../../proteus/postgres/entities/index.js";
import type { ServerHandler } from "../../../types/context.js";
import { runRequiredDimensionQuery } from "../utils/required-filter.js";
import { escapeLike } from "../../../utils/escape-like.js";

// Raw ORDER BY expression for the required (filtered-count) path — counts are computed aliases.
const ARTIST_ORDER_SQL: Record<string, string> = {
  albumCount: "album_count",
  name: "d.name",
};
const orderExpr = (field: string, dir: "asc" | "desc"): string =>
  `${ARTIST_ORDER_SQL[field] ?? "song_count"} ${dir === "asc" ? "ASC" : "DESC"}, d.id ASC`;

// The order applied when no explicit sort is given (popularity first).
const DEFAULT_SORT = [{ field: "songCount", dir: "desc" as const }];

const toBrowseArtist = (artist: Artist): BrowseArtist => ({
  id: artist.id,
  name: artist.name,
  artUrl: artist.artUrl ?? null,
  imageUrl: artist.artistImageUrl,
  songCount: artist.songCount,
  albumCount: artist.albumCount,
});

/**
 * `GET /v1/artists` — the artist browse list. `prefix` (the A–Z letter bar) filters by `name ILIKE
 * 'x%'`; otherwise the full list, in the chosen (default songCount) order. Free-text search lives on
 * `POST /v1/search/artists`, not here. With the opinionated `required*` filters it becomes a raw
 * JOIN+GROUP over the qualifying charts (accurate filtered counts + sort).
 */
export const artistsHandler: ServerHandler<
  typeof artistsRequestSchema,
  ArtistsResponse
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
      table: "Artist",
      songFk: "artist_id",
      columns: ["art_url", "artist_image_url"],
      counts: {
        song_count: "COUNT(DISTINCT s.id)",
        album_count: "COUNT(DISTINCT s.album_id)",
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

  const orderBy = buildOrder(sort.length ? sort : DEFAULT_SORT);
  const criteria = prefix ? { name: { $ilike: `${escapeLike(prefix)}%` } } : {};

  const { data, ...pagination } = await ctx.db
    .repository(Artist)
    .findPaginated(criteria, { order: orderBy, page, pageSize });

  return {
    body: { ...pagination, data: data.map(toBrowseArtist) },
  };
};
