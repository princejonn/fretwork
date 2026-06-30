import type { SetlistSongItem, SetlistSongsResponse } from "@fretwork/contract";
import { InternalServerError, NotFoundError } from "@lindorm/errors";
import { uniq } from "@lindorm/utils";
import {
  Album,
  Setlist,
  SetlistRole,
  SetlistSong,
  Song,
} from "../../../proteus/postgres/entities/index.js";
import type { ServerHandler } from "../../../types/context.js";
import { setlistSongsRequestSchema } from "../schemas/setlist-songs-request.js";

/**
 * `GET /v1/setlists/:setlistId/songs` — the setlist's tracklist. A parent unions
 * its children (memberships hang off children/leaves, never parents), tagging each
 * row with the child's role; a child/leaf reads its own. Matched songs are
 * hydrated from Song (+ Album names) in two batched, cached reads; unmatched
 * ("missing") rows keep their curated artist/name. 404 when the setlist is unknown.
 */
export const setlistSongsHandler: ServerHandler<
  typeof setlistSongsRequestSchema,
  SetlistSongsResponse
> = async (ctx) => {
  const proteus = ctx.proteus;
  if (!proteus)
    throw new InternalServerError("Proteus source not configured", {
      code: "proteus_not_configured",
    });

  const { setlistId, page, pageSize, dir, order } = ctx.data;

  const setlist = await proteus.repository(Setlist).findOne({ id: setlistId });
  if (!setlist) {
    throw new NotFoundError("Setlist not found", {
      code: "setlist_not_found",
      data: { setlistId },
    });
  }

  // Memberships live on children/leaves. A parent → its children; otherwise itself.
  const children = await proteus.repository(Setlist).find({ parentId: setlist.id });
  const targets = children.length ? children : [setlist];

  const roles = await proteus.repository(SetlistRole).find({});
  const roleKey = new Map(roles.map((r) => [r.id, r.key]));
  const roleOf = new Map(
    targets.map((t) => [t.id, t.roleId ? (roleKey.get(t.roleId) ?? null) : null]),
  );

  const orderBy = { [order]: dir === "asc" ? "ASC" : "DESC" } as Partial<
    Record<keyof SetlistSong, "ASC" | "DESC">
  >;
  const { data: members, ...pagination } = await proteus
    .repository(SetlistSong)
    .findPaginated(
      { setlistId: { $in: targets.map((t) => t.id) } },
      { order: orderBy, page, pageSize },
    );

  const nonNull = (v: string | null): v is string => v != null;
  const songIds = uniq<string>(members.map((m) => m.songId).filter(nonNull));
  const songs = songIds.length
    ? await proteus.repository(Song).find({ id: { $in: songIds } })
    : [];
  const songById = new Map(songs.map((s) => [s.id, s]));

  const albumIds = uniq<string>(songs.map((s) => s.albumId).filter(nonNull));
  const albums = albumIds.length
    ? await proteus.repository(Album).find({ id: { $in: albumIds } })
    : [];
  const albumName = new Map(albums.map((a) => [a.id, a.name]));

  return {
    body: {
      ...pagination,
      data: members.map((member): SetlistSongItem => {
        const song = member.songId ? songById.get(member.songId) : undefined;
        return {
          name: member.name,
          artist: member.artist,
          matched: !!song,
          songId: member.songId,
          songKey: song?.songKey ?? null,
          album: song?.albumId ? (albumName.get(song.albumId) ?? null) : null,
          year: song?.year ?? null,
          albumArtMd5: song?.albumArtMd5 ?? null,
          chartCount: song?.chartCount ?? 0,
          role: roleOf.get(member.setlistId) ?? null,
        };
      }),
    },
  };
};
