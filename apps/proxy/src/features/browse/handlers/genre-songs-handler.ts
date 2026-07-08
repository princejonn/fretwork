import type { BrowseSong, SongsResponse } from "@fretwork/contract";
import { buildOrder } from "../utils/build-order.js";
import { InternalServerError } from "@lindorm/errors";
import { Song } from "../../../proteus/postgres/entities/index.js";
import type { ServerHandler } from "../../../types/context.js";
import { genreSongsRequestSchema } from "../schemas/genre-songs-request.js";
import { loadSongCardData } from "../utils/song-card-data.js";

/**
 * `GET /v1/genres/:genreId/songs` — songs in this genre. `Song.genreId` is a real
 * column, so this is a direct paginated repository read (cached), sortable by any
 * Song column, with the album loaded via a relation.
 */
export const genreSongsHandler: ServerHandler<
  typeof genreSongsRequestSchema,
  SongsResponse
> = async (ctx) => {
  const proteus = ctx.proteus;
  if (!proteus)
    throw new InternalServerError("Proteus source not configured", {
      code: "proteus_not_configured",
    });

  const { genreId, page, pageSize, sort } = ctx.data;
  const orderBy = buildOrder(sort);

  const { data: songs, ...pagination } = await proteus.repository(Song).findPaginated(
    { genreId, chartCount: { $gt: 0 } }, // exclude orphan (0-chart) songs
    { order: orderBy, relations: ["album"], page, pageSize },
  );

  const card = await loadSongCardData(
    proteus,
    songs.map((s) => s.id),
  );

  return {
    body: {
      ...pagination,
      data: songs.map((song): BrowseSong => ({
        id: song.id,
        songKey: song.songKey,
        name: song.name,
        artist: song.artistCredit,
        album: song.album?.name ?? null,
        year: song.year,
        artUrl: song.artUrl,
        chartCount: song.chartCount,
        hasPreview: card.hasPreview.has(song.id),
        charts: card.chartsBySong.get(song.id) ?? [],
      })),
    },
  };
};
