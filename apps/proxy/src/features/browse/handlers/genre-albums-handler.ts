import type { AlbumsResponse, BrowseAlbum } from "@fretwork/contract";
import { InternalServerError } from "@lindorm/errors";
import { uniq } from "@lindorm/utils";
import { genreAlbumsRequestSchema } from "../schemas/genre-albums-request.js";
import { Album, Artist, GenreAlbum } from "../../../proteus/postgres/entities/index.js";
import type { ServerHandler } from "../../../types/context.js";
import { runRequiredDimensionQuery } from "../utils/required-filter.js";

// One normalized album row, shared by both paths before the artist-name hydration.
type Row = {
  id: string;
  name: string;
  artistId: string;
  year: string | null;
  artUrl: string | null;
  songCount: number;
};

/**
 * `GET /v1/genres/:genreId/albums` — albums with a song in this genre, ordered
 * by their genre-scoped song count (from the GenreAlbum junction). Hydrates the
 * album display fields with one batched, cached `find`. With the opinionated
 * `required*` filters it drops to a raw JOIN+GROUP scoped to this genre over the
 * qualifying charts (accurate filtered counts + sort).
 */
export const genreAlbumsHandler: ServerHandler<
  typeof genreAlbumsRequestSchema,
  AlbumsResponse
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

  let rows: Row[];
  let pagination: Omit<AlbumsResponse, "data">;
  if (
    requiredInstruments.length > 0 ||
    requiredAuthors.length > 0 ||
    requiredDifficulties.length > 0
  ) {
    const { rows: raw, total } = await runRequiredDimensionQuery(ctx.db, {
      table: "album",
      songFk: "album_id",
      columns: ["artist_id", "year", "art_url"],
      counts: { song_count: "COUNT(DISTINCT s.id)" },
      orderBy: `song_count ${dir === "asc" ? "ASC" : "DESC"}, d.id ASC`,
      scope: { column: "genre_id", value: genreId, on: "s" },
      requiredInstruments,
      requiredAuthors,
      requiredDifficulties,
      page,
      pageSize,
    });
    rows = raw.map((r) => ({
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
    const { data: links, ...rest } = await ctx.db.repository(GenreAlbum).findPaginated(
      { genreId },
      {
        order: { songCount: dir === "asc" ? "ASC" : "DESC", id: "ASC" },
        page,
        pageSize,
      },
    );
    const albums = links.length
      ? await ctx.db.repository(Album).find({ id: { $in: links.map((l) => l.albumId) } })
      : [];
    const byId = new Map(albums.map((a) => [a.id, a]));
    rows = links.map((link) => {
      const album = byId.get(link.albumId);
      return {
        id: link.albumId,
        name: album?.name ?? "",
        artistId: album?.artistId ?? "",
        year: album?.year ?? null,
        artUrl: album?.artUrl ?? null,
        songCount: link.songCount, // genre-scoped
      };
    });
    pagination = rest;
  }

  const artistIds = uniq(rows.map((r) => r.artistId).filter(Boolean));
  const artists = artistIds.length
    ? await ctx.db.repository(Artist).find({ id: { $in: artistIds } })
    : [];
  const artistName = new Map(artists.map((a) => [a.id, a.name]));

  return {
    body: {
      ...pagination,
      data: rows.map((r): BrowseAlbum => ({
        id: r.id,
        name: r.name,
        artist: r.artistId ? (artistName.get(r.artistId) ?? "") : "",
        artistId: r.artistId,
        year: r.year,
        artUrl: r.artUrl,
        songCount: r.songCount,
      })),
    },
  };
};
