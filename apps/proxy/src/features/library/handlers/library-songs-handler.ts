import {
  librarySongsRequestSchema,
  type BrowseSong,
  type SongsResponse,
} from "@fretwork/contract";
import { InternalServerError } from "@lindorm/errors";
import { uniq } from "@lindorm/utils";
import { Album, Song } from "../../../proteus/postgres/entities/index.js";
import type { ServerHandler } from "../../../types/context.js";
import { loadSongCardData } from "../../browse/utils/song-card-data.js";

/**
 * `POST /v1/library/songs` — hydrate a page of the desktop Library's owned songs into browse cards. The
 * client sends the `songIds` it resolved from its local scan; we return them name-sorted + paginated as
 * `BrowseSong`s (narrow charts for the card's instrument pick), so the Library reuses the same
 * `SongCard` grid as browse.
 */
export const librarySongsHandler: ServerHandler<
  typeof librarySongsRequestSchema,
  SongsResponse
> = async (ctx) => {
  if (!ctx.db)
    throw new InternalServerError("Proteus source not configured", {
      code: "proteus_not_configured",
    });

  const { songIds, page, pageSize } = ctx.data;
  if (songIds.length === 0)
    return {
      body: { total: 0, page, pageSize, totalPages: 0, hasMore: false, data: [] },
    };

  const { data: songs, ...pagination } = await ctx.db
    .repository(Song)
    .findPaginated(
      { id: { $in: songIds } },
      { order: { name: "ASC", id: "ASC" }, page, pageSize },
    );

  const nonNull = (v: string | null): v is string => v != null;
  const albumIds = uniq<string>(songs.map((s) => s.albumId).filter(nonNull));
  const albums = albumIds.length
    ? await ctx.db.repository(Album).find({ id: { $in: albumIds } })
    : [];
  const albumName = new Map(albums.map((a) => [a.id, a.name]));

  const card = await loadSongCardData(
    ctx.db,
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
