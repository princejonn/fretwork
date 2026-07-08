import type { BrowseSong, SongsResponse } from "@fretwork/contract";
import { buildOrder } from "../utils/build-order.js";
import { InternalServerError, NotFoundError } from "@lindorm/errors";
import { uniq } from "@lindorm/utils";
import { Album, Author, Song } from "../../../proteus/postgres/entities/index.js";
import type { ServerHandler } from "../../../types/context.js";
import { authorSongsRequestSchema } from "../schemas/author-songs-request.js";
import { loadSongCardData } from "../utils/song-card-data.js";

/**
 * `GET /v1/authors/:authorId/songs` — the distinct songs this author has charted.
 * Author→song is many-to-many via ChartAuthor, so it's an EXISTS over the Song
 * (aliased `t0`) rather than a direct column; sortable by Song columns, paginated.
 * Album names are hydrated with one batched, cached `find`. 404 when unknown.
 */
export const authorSongsHandler: ServerHandler<
  typeof authorSongsRequestSchema,
  SongsResponse
> = async (ctx) => {
  const proteus = ctx.proteus;
  if (!proteus)
    throw new InternalServerError("Proteus source not configured", {
      code: "proteus_not_configured",
    });

  const { authorId, page, pageSize, sort } = ctx.data;

  const author = await proteus.repository(Author).findOne({ id: authorId });
  if (!author) {
    throw new NotFoundError("Author not found", {
      code: "author_not_found",
      data: { authorId },
    });
  }

  const orderBy = buildOrder(sort);

  const [songs, total] = await proteus
    .queryBuilder(Song)
    .whereRaw({
      __brand: "SqlFragment" as const,
      sql:
        `EXISTS (SELECT 1 FROM "Chart" c` +
        ` JOIN "ChartAuthor" ca ON ca.chart_id = c.id` +
        ` WHERE c.song_id = t0.id AND ca.author_id = $1)`,
      params: [authorId],
    })
    .orderBy(orderBy)
    .skip((page - 1) * pageSize)
    .take(pageSize)
    .getManyAndCount();

  const totalPages = Math.ceil(total / pageSize);

  const nonNull = (v: string | null): v is string => v != null;
  const albumIds = uniq<string>(songs.map((s) => s.albumId).filter(nonNull));
  const albums = albumIds.length
    ? await proteus.repository(Album).find({ id: { $in: albumIds } })
    : [];
  const albumName = new Map(albums.map((a) => [a.id, a.name]));

  const card = await loadSongCardData(
    proteus,
    songs.map((s) => s.id),
  );

  return {
    body: {
      total,
      page,
      pageSize,
      totalPages,
      hasMore: page * pageSize < total,
      data: songs.map((song): BrowseSong => ({
        id: song.id,
        songKey: song.songKey,
        name: song.name,
        artist: song.artistCredit,
        album: song.albumId ? (albumName.get(song.albumId) ?? null) : null,
        year: song.year,
        artUrl: song.artUrl,
        chartCount: song.chartCount,
        hasPreview: card.hasPreview.has(song.id),
        charts: card.chartsBySong.get(song.id) ?? [],
      })),
    },
  };
};
