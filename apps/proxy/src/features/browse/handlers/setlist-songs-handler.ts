import type { SetlistSongItem, SetlistSongsResponse } from "@fretwork/contract";
import { buildOrder } from "../utils/build-order.js";
import { InternalServerError, NotFoundError } from "@lindorm/errors";
import { uniq } from "@lindorm/utils";
import {
  Album,
  Setlist,
  SetlistRole,
  SetlistSong,
} from "../../../proteus/postgres/entities/index.js";
import type { ServerHandler } from "../../../types/context.js";
import { setlistSongsRequestSchema } from "../schemas/setlist-songs-request.js";
import { loadSongCardData } from "../utils/song-card-data.js";

/**
 * `GET /v1/setlists/:setlistId/songs` — the setlist's tracklist. A parent unions
 * its children (memberships hang off children/leaves, never parents), tagging each
 * row with the child's role; a child/leaf reads its own. The matched Song rides
 * along via the `song` relation; album names are one further batched, cached read
 * (a second hop). 404 when the setlist is unknown.
 *
 * **Uncharted entries are hidden.** A curated tracklist row we couldn't resolve to a
 * catalog song (`songId IS NULL` — the song is on the list but nobody has charted it)
 * is NOT served: it would render as a dead, unclickable card. We keep the rows (the
 * curated data is preserved) but only serve resolved ones — on BOTH paths, since the
 * filter rides the single union query. `Setlist.songCount` counts the same rows
 * (`refreshSetlistCounts`), so the count always agrees with what's shown.
 */
export const setlistSongsHandler: ServerHandler<
  typeof setlistSongsRequestSchema,
  SetlistSongsResponse
> = async (ctx) => {
  if (!ctx.db)
    throw new InternalServerError("Proteus source not configured", {
      code: "proteus_not_configured",
    });

  const { setlistId, page, pageSize, sort } = ctx.data;

  const setlist = await ctx.db.repository(Setlist).findOne({ id: setlistId });
  if (!setlist) {
    throw new NotFoundError("Setlist not found", {
      code: "setlist_not_found",
      data: { setlistId },
    });
  }

  // Memberships live on children/leaves. A parent → its children; otherwise itself.
  const children = await ctx.db.repository(Setlist).find({ parentId: setlist.id });
  const targets = children.length ? children : [setlist];

  const roles = await ctx.db.repository(SetlistRole).find({});
  const roleKey = new Map(roles.map((r) => [r.id, r.key]));
  const roleOf = new Map(
    targets.map((t) => [t.id, t.roleId ? (roleKey.get(t.roleId) ?? null) : null]),
  );

  const orderBy = buildOrder(sort);
  const { data: members, ...pagination } = await ctx.db
    .repository(SetlistSong)
    .findPaginated(
      { setlistId: { $in: targets.map((t) => t.id) }, songId: { $exists: true } },
      { order: orderBy, relations: ["song"], page, pageSize },
    );

  const nonNull = (v: string | null): v is string => v != null;
  const albumIds = uniq<string>(
    members.map((m) => m.song?.albumId ?? null).filter(nonNull),
  );
  const albums = albumIds.length
    ? await ctx.db.repository(Album).find({ id: { $in: albumIds } })
    : [];
  const albumName = new Map(albums.map((a) => [a.id, a.name]));

  const card = await loadSongCardData(
    ctx.db,
    members.map((m) => m.songId).filter(nonNull),
  );

  return {
    body: {
      ...pagination,
      data: members.map((member): SetlistSongItem => {
        const song = member.song;
        return {
          name: member.name,
          artist: member.artist,
          matched: !!song,
          songId: member.songId,
          songKey: song?.songKey ?? null,
          album: song?.albumId ? (albumName.get(song.albumId) ?? null) : null,
          year: song?.year ?? null,
          artUrl: song?.artUrl ?? null,
          chartCount: song?.chartCount ?? 0,
          role: roleOf.get(member.setlistId) ?? null,
          hasPreview: member.songId ? card.hasPreview.has(member.songId) : false,
          charts: member.songId ? (card.chartsBySong.get(member.songId) ?? []) : [],
        };
      }),
    },
  };
};
