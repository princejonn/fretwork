import type { IProteusSource } from "@lindorm/proteus";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  Setlist,
  SetlistCategory,
  SetlistRole,
  SetlistSong,
} from "../../../proteus/postgres/entities/index.js";
import { setlistSeeds } from "./sources.js";

type OfficialSetlist = {
  source: string;
  primaryCharter: string | null;
  songs: Array<{ name: string; artist: string }>;
};

const keyToId = async (
  source: IProteusSource,
  entity: typeof SetlistCategory | typeof SetlistRole,
): Promise<Map<string, string>> => {
  const rows = await source.repository(entity).find({});
  return new Map(rows.map((row) => [row.key, row.id]));
};

/**
 * Seed the official game setlists + their on-disc songs from the ported wiki
 * tracklists (setlists.json) and the source icon map. Every source becomes a
 * Setlist (so charts can link by icon); the ones with a known disc tracklist also
 * get their SetlistSongs (role = official). Idempotent (Setlist by slug,
 * SetlistSong by setlist+artist+name). SetlistSong.song is resolved separately by
 * the membership matcher; the DB is canonical + admin-extensible after this.
 */
export const seedSetlists = async (source: IProteusSource): Promise<void> => {
  const categories = await keyToId(source, SetlistCategory);
  const roles = await keyToId(source, SetlistRole);
  const gameCategoryId = categories.get("game");
  const officialRoleId = roles.get("official");
  if (!gameCategoryId || !officialRoleId)
    throw new Error("seedSetlists: SetlistCategory/SetlistRole lookups not seeded");

  const tracklists = JSON.parse(
    readFileSync(join(import.meta.dirname, "setlists.json"), "utf8"),
  ) as OfficialSetlist[];
  const songsBySource = new Map(tracklists.map((t) => [t.source, t.songs]));

  const setlistRepo = source.repository(Setlist);
  const setlistSongRepo = source.repository(SetlistSong);

  for (const [order, seed] of setlistSeeds().entries()) {
    const setlist = await setlistRepo.findOneOrSave(
      { slug: seed.slug },
      {
        slug: seed.slug,
        name: seed.name,
        categoryId: gameCategoryId,
        displayOrder: order,
        description: null,
        artUrl: null,
        officialIcons: seed.officialIcons,
        dlcIcons: seed.dlcIcons,
      },
    );

    for (const song of songsBySource.get(seed.name) ?? []) {
      await setlistSongRepo.findOneOrSave(
        { setlistId: setlist.id, artist: song.artist, name: song.name },
        {
          setlist,
          artist: song.artist,
          name: song.name,
          roleId: officialRoleId,
          pack: null,
          song: null,
        },
      );
    }
  }
};
