import {
  dimensionSearchRequestSchema,
  type AlbumsResponse,
  type BrowseAlbum,
} from "@fretwork/contract";
import { InternalServerError } from "@lindorm/errors";
import { uniq } from "@lindorm/utils";
import { Album, Artist } from "../../../proteus/postgres/entities/index.js";
import type { ServerHandler } from "../../../types/context.js";
import { frag } from "../queries/project-songs.js";
import { relevanceOrder } from "../../../utils/relevance-order.js";
import { textMatchWhere } from "../../../utils/text-match-where.js";

/**
 * `POST /v1/search/albums` — relevance name-search over albums (exact → prefix → contains → fuzzy).
 * **Pure**: no settings/required filter (browse-only). Batch-loads the page's artist names for the
 * `BrowseAlbum` DTO (album cards + breadcrumb link).
 */
export const searchAlbumsHandler: ServerHandler<
  typeof dimensionSearchRequestSchema,
  AlbumsResponse
> = async (ctx) => {
  if (!ctx.db)
    throw new InternalServerError("Proteus source not configured", {
      code: "proteus_not_configured",
    });

  const { query, page, pageSize } = ctx.data;
  const [albums, total] = await ctx.db
    .queryBuilder(Album)
    .whereRaw(frag(textMatchWhere(["t0.name"], query)))
    .orderByRaw(frag(relevanceOrder(["t0.name"], query, "t0.song_count DESC, t0.id ASC")))
    .skip((page - 1) * pageSize)
    .take(pageSize)
    .getManyAndCount();

  const artistIds = uniq(albums.map((album) => album.artistId));
  const artists = artistIds.length
    ? await ctx.db.repository(Artist).find({ id: { $in: artistIds } })
    : [];
  const artistName = new Map(artists.map((artist) => [artist.id, artist.name]));

  return {
    body: {
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
      hasMore: page * pageSize < total,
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
