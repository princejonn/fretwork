import type { ArtistsResponse, BrowseArtist } from "@fretwork/contract";
import { InternalServerError } from "@lindorm/errors";
import { genreArtistsRequestSchema } from "../schemas/genre-artists-request.js";
import { Artist, GenreArtist } from "../../../proteus/postgres/entities/index.js";
import type { ServerHandler } from "../../../types/context.js";
import { runRequiredDimensionQuery } from "../utils/required-filter.js";

/**
 * `GET /v1/genres/:genreId/artists` — artists with a song in this genre, ordered
 * by their genre-scoped song count (from the GenreArtist junction). Hydrates the
 * artist name (+ global albumCount) with one batched, cached `find`. With the
 * opinionated `required*` filters it drops to a raw JOIN+GROUP scoped to this genre
 * over the qualifying charts (accurate filtered counts + sort).
 */
export const genreArtistsHandler: ServerHandler<
  typeof genreArtistsRequestSchema,
  ArtistsResponse
> = async (ctx) => {
  if (!ctx.db)
    throw new InternalServerError("Proteus source not configured", {
      code: "proteus_not_configured",
    });

  const {
    genreId,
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
      table: "Artist",
      songFk: "artist_id",
      columns: ["art_url", "artist_image_url"],
      counts: {
        song_count: "COUNT(DISTINCT s.id)",
        album_count: "COUNT(DISTINCT s.album_id)",
      },
      orderBy: `song_count ${dir === "asc" ? "ASC" : "DESC"}, d.id ASC`,
      scope: { column: "genre_id", value: genreId, on: "s" },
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

  const { data: links, ...pagination } = await ctx.db
    .repository(GenreArtist)
    .findPaginated(
      { genreId },
      { order: { songCount: dir === "asc" ? "ASC" : "DESC", id: "ASC" }, page, pageSize },
    );

  const artists = links.length
    ? await ctx.db.repository(Artist).find({ id: { $in: links.map((l) => l.artistId) } })
    : [];
  const byId = new Map(artists.map((a) => [a.id, a]));

  return {
    body: {
      ...pagination,
      data: links.map((link) => {
        const artist = byId.get(link.artistId);
        return {
          id: link.artistId,
          name: artist?.name ?? "",
          artUrl: artist?.artUrl ?? null,
          imageUrl: artist?.artistImageUrl ?? null,
          songCount: link.songCount, // genre-scoped
          albumCount: artist?.albumCount ?? 0, // global
        };
      }),
    },
  };
};
