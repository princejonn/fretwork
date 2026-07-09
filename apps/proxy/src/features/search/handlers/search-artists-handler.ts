import {
  dimensionSearchRequestSchema,
  type ArtistsResponse,
  type BrowseArtist,
} from "@fretwork/contract";
import { InternalServerError } from "@lindorm/errors";
import { Artist } from "../../../proteus/postgres/entities/index.js";
import type { ServerHandler } from "../../../types/context.js";
import { frag } from "../queries/project-songs.js";
import { relevanceOrder } from "../../../utils/relevance-order.js";
import { textMatchWhere } from "../../../utils/text-match-where.js";

/**
 * `POST /v1/search/artists` — relevance name-search over artists (exact → prefix → contains → fuzzy
 * trigram, popularity tiebreak). **Pure**: no settings/required filter (that's browse-only). Returns
 * the same lightweight `BrowseArtist` DTO as the artist browse list.
 */
export const searchArtistsHandler: ServerHandler<
  typeof dimensionSearchRequestSchema,
  ArtistsResponse
> = async (ctx) => {
  if (!ctx.db)
    throw new InternalServerError("Proteus source not configured", {
      code: "proteus_not_configured",
    });

  const { query, page, pageSize } = ctx.data;
  const [rows, total] = await ctx.db
    .queryBuilder(Artist)
    .whereRaw(frag(textMatchWhere(["t0.name"], query)))
    .orderByRaw(frag(relevanceOrder(["t0.name"], query, "t0.song_count DESC, t0.id ASC")))
    .skip((page - 1) * pageSize)
    .take(pageSize)
    .getManyAndCount();

  return {
    body: {
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
      hasMore: page * pageSize < total,
      data: rows.map((artist): BrowseArtist => ({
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
