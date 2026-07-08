import type { AlbumsResponse, BrowseAlbum } from "@fretwork/contract";
import { InternalServerError } from "@lindorm/errors";
import { uniq } from "@lindorm/utils";
import { buildOrder } from "../utils/build-order.js";
import { nameFilter } from "../utils/name-filter.js";
import { albumsRequestSchema } from "../schemas/albums-request.js";
import { Album, Artist } from "../../../proteus/postgres/entities/index.js";
import type { ServerHandler } from "../../../types/context.js";
import { runRequiredDimensionQuery } from "../utils/required-filter.js";

// Raw ORDER BY expression for the required (filtered-count) path — songCount is a computed alias.
const ALBUM_ORDER_SQL: Record<string, string> = {
  year: "d.year",
  name: "d.name",
};
const orderExpr = (field: string, dir: "asc" | "desc"): string =>
  `${ALBUM_ORDER_SQL[field] ?? "song_count"} ${dir === "asc" ? "ASC" : "DESC"}, d.id ASC`;

/**
 * The album browse list, ordered by songCount (default), year, or name. Serves
 * both `GET /v1/albums` (global) and `GET /v1/artists/:artistId/albums` — the
 * latter narrows by the `artistId` path param. Optional `search` filters by name.
 * With the opinionated `required*` filters it becomes a raw JOIN+GROUP over the
 * qualifying charts (accurate filtered counts + sort); otherwise a cached read.
 */
export const albumsHandler: ServerHandler<
  typeof albumsRequestSchema,
  AlbumsResponse
> = async (ctx) => {
  if (!ctx.proteus)
    throw new InternalServerError("Proteus source not configured", {
      code: "proteus_not_configured",
    });

  const { page, pageSize, sort, artistId, search, requiredInstruments, requiredAuthors } =
    ctx.data;

  let albums: Array<
    Pick<Album, "id" | "name" | "artistId" | "year" | "artUrl" | "songCount">
  >;
  let pagination: Omit<AlbumsResponse, "data">;
  if (requiredInstruments.length > 0 || requiredAuthors.length > 0) {
    const term = sort[0] ?? { field: "songCount", dir: "desc" as const };
    const { rows, total } = await runRequiredDimensionQuery(ctx.proteus, {
      table: "Album",
      songFk: "album_id",
      columns: ["artist_id", "year", "art_url"],
      counts: { song_count: "COUNT(DISTINCT s.id)" },
      orderBy: orderExpr(term.field, term.dir),
      nameSearch: search,
      scope: artistId ? { column: "artist_id", value: artistId } : undefined,
      requiredInstruments,
      requiredAuthors,
      page,
      pageSize,
    });
    albums = rows.map((r) => ({
      id: r.id as string,
      name: r.name as string,
      artistId: r.artist_id as string,
      year: (r.year as string | null) ?? null,
      artUrl: (r.art_url as string | null) ?? null,
      songCount: Number(r.song_count),
    }));
    pagination = {
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
      hasMore: page * pageSize < total,
    };
  } else {
    const orderBy = buildOrder(sort);
    const criteria = {
      ...(artistId ? { artistId } : {}),
      ...(search ? nameFilter(search) : {}),
    };
    const { data, ...rest } = await ctx.proteus
      .repository(Album)
      .findPaginated(criteria, { order: orderBy, page, pageSize });
    albums = data;
    pagination = rest;
  }

  // Batch-load the artist names for this page (album cards + breadcrumb link).
  const artistIds = uniq(albums.map((album) => album.artistId));
  const artists = artistIds.length
    ? await ctx.proteus.repository(Artist).find({ id: { $in: artistIds } })
    : [];
  const artistName = new Map(artists.map((artist) => [artist.id, artist.name]));

  return {
    body: {
      ...pagination,
      data: albums.map((album): BrowseAlbum => ({
        id: album.id,
        name: album.name,
        artist: artistName.get(album.artistId) ?? "",
        artistId: album.artistId,
        year: album.year,
        artUrl: album.artUrl,
        songCount: album.songCount,
      })),
    },
  };
};
