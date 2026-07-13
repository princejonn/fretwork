import { songKey } from "@fretwork/core";
import type { IProteusSource } from "@lindorm/proteus";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { PoolClient } from "pg";
import {
  Setlist,
  SetlistCategory,
  SetlistRole,
} from "../../../proteus/postgres/entities/index.js";
import { cdnUrl } from "../../../utils/media-url.js";
import { buildCatalogIndex, matchSong } from "./match-catalog.js";
import { refreshSetlistCounts } from "./refresh-setlist-counts.js";

type Game = {
  slug: string;
  name: string;
  category: "game" | "custom";
  /** Curated cover: a relative `/cdn/setlists/<slug>.<ext>` (self-hosted, {@link cdnUrl} builds the
   *  public URL) or a full URL; games only → the parent's artUrl. */
  cover?: string;
};
type SourceMapping = { source: string; game: string; role: string };
type Tracklist = { source: string; songs: Array<{ artist: string; name: string }> };

const readData = <T>(file: string): T =>
  JSON.parse(readFileSync(join(import.meta.dirname, "data", file), "utf8")) as T;

// The child a non-wiki song lands in. A recognized special list (demo/tutorial/
// bonus) keeps its kind. Otherwise: a game that HAS a wiki puts it in `store` (we
// have it, the wiki doesn't bless it as official); a game with NO wiki at all puts
// it in `track` — a plain list with no official/missing semantics (the source IS
// the game, e.g. the On Tour handhelds — we just can't verify a tracklist), the
// same honest role we give community customs.
const SPECIAL = new Set(["demo", "tutorial", "bonus"]);
const storeKind = (sourceRole: string, hasWiki: boolean): string =>
  SPECIAL.has(sourceRole) ? sourceRole : hasWiki ? "store" : "track";

const childSlug = (gameSlug: string, role: string): string => `${gameSlug}-${role}`;

export type BuildResult = {
  setlists: number;
  setlistSongs: number;
  matched: number;
  missing: number;
  recovered: number; // wiki songs linked via another source (not the game's own)
};

/**
 * Build the setlist tree + memberships from the curated data files, over the
 * already-loaded catalog. Idempotent and standalone (no song reload) — safe to
 * re-run after each delta. The wiki (tracklists.json) is authoritative for what's
 * `official`; everything else we have for a game is `store`; enchor only tells us
 * the game (source → game via source-map.json) and the special-list kind.
 */
export const buildSetlists = async (
  // A transaction context or a source (both expose repository + client). Callers wrap
  // this in `source.transaction(...)` so the clean-slate + rebuild is atomic.
  source: Pick<IProteusSource, "repository" | "client">,
): Promise<BuildResult> => {
  const games = readData<Game[]>("games.json");
  const sourceMap = readData<SourceMapping[]>("source-map.json");
  const tracklists = readData<Tracklist[]>("tracklists.json");

  const gameByName = new Map(games.map((g) => [g.name, g]));
  const roleBySource = new Map(sourceMap.map((s) => [s.source, s]));
  // wiki official songKeys per game (+ the curated rows for "missing" detection)
  const wikiByGame = new Map<string, Map<string, { artist: string; name: string }>>();
  for (const tl of tracklists) {
    const m = new Map<string, { artist: string; name: string }>();
    for (const s of tl.songs)
      m.set(songKey(s.artist, s.name), { artist: s.artist, name: s.name });
    wikiByGame.set(tl.source, m);
  }

  const categories = new Map(
    (await source.repository(SetlistCategory).find({})).map((r) => [r.key, r.id]),
  );
  const roleIds = new Map(
    (await source.repository(SetlistRole).find({})).map((r) => [r.key, r.id]),
  );
  const setlistRepo = source.repository(Setlist);
  const client = await source.client<PoolClient>();

  // Clean slate so re-runs are idempotent and never accumulate stale setlists — but ONLY the
  // non-festival layer: the two Fortnite Festival leaves are owned by their own workers (append-only
  // catalog + diff-rebuilt daily), so wiping them here would fight those workers. Scope every delete
  // to `category_id <> festival`. (Charts/songs are untouched.) The caller's transaction makes a
  // mid-rebuild failure roll back instead of leaving setlists wiped.
  const festivalCatId = categories.get("festival")!;
  await client.query(
    `DELETE FROM "setlist_song" WHERE setlist_id IN (SELECT id FROM "setlist" WHERE category_id <> $1)`,
    [festivalCatId],
  );
  await client.query(
    `DELETE FROM "setlist" WHERE parent_id IS NOT NULL AND category_id <> $1`,
    [festivalCatId],
  );
  await client.query(`DELETE FROM "setlist" WHERE category_id <> $1`, [festivalCatId]);

  // Which song-roles each game needs as children (games only; community is a leaf).
  const childRoles = new Map<string, Set<string>>();
  for (const sm of sourceMap) {
    const game = gameByName.get(sm.game);
    if (!game || game.category !== "game") continue;
    const set = childRoles.get(sm.game) ?? new Set<string>();
    if (wikiByGame.has(sm.game)) set.add("official");
    set.add(storeKind(sm.role, wikiByGame.has(sm.game)));
    childRoles.set(sm.game, set);
  }

  // ── Seed the tree ──────────────────────────────────────────────────────
  // setlist id by (gameName, role|"") — "" = the parent / community leaf.
  const idByKey = new Map<string, string>();
  let order = 0;
  for (const game of games) {
    if (game.category === "custom") {
      const leaf = await setlistRepo.findOneOrSave(
        { slug: game.slug },
        {
          slug: game.slug,
          name: game.name,
          categoryId: categories.get("custom")!,
          parent: null,
          roleId: roleIds.get("track")!,
          sourceName: game.name,
          displayOrder: order++,
          description: null,
          // Custom leaves usually have no box art (they collage), but honour a curated cover if one
          // is set (e.g. an official expansion like Rock Band Rivals).
          artUrl: cdnUrl(game.cover),
        },
      );
      const leafCover = cdnUrl(game.cover);
      if (leaf.artUrl !== leafCover) {
        await client.query(`UPDATE "setlist" SET art_url = $1 WHERE id = $2`, [
          leafCover,
          leaf.id,
        ]);
      }
      idByKey.set(`${game.name}|track`, leaf.id);
      continue;
    }
    const parent = await setlistRepo.findOneOrSave(
      { slug: game.slug },
      {
        slug: game.slug,
        name: game.name,
        categoryId: categories.get("game")!,
        parent: null,
        roleId: null,
        sourceName: null,
        displayOrder: order++,
        description: null,
        artUrl: cdnUrl(game.cover),
      },
    );
    // findOneOrSave won't refresh an existing parent, so reconcile the curated cover in place.
    const cover = cdnUrl(game.cover);
    if (parent.artUrl !== cover) {
      await client.query(`UPDATE "setlist" SET art_url = $1 WHERE id = $2`, [
        cover,
        parent.id,
      ]);
    }
    idByKey.set(`${game.name}|`, parent.id);
    for (const role of childRoles.get(game.name) ?? []) {
      const child = await setlistRepo.findOneOrSave(
        { slug: childSlug(game.slug, role) },
        {
          slug: childSlug(game.slug, role),
          name: `${game.name} — ${role}`,
          categoryId: categories.get("game")!,
          parent,
          roleId: roleIds.get(role)!,
          sourceName: null,
          displayOrder: order++,
          description: null,
          artUrl: null,
        },
      );
      idByKey.set(`${game.name}|${role}`, child.id);
    }
  }

  // ── Memberships (SetlistSong): one row per (song, child setlist) ────────
  // every catalog song's (source, song) facts
  const { rows: facts } = await client.query<{
    song_id: string;
    song_key: string;
    artist: string;
    name: string;
    source: string;
  }>(
    `SELECT DISTINCT s.id song_id, s.song_key, s.artist_credit artist, s.name, c.source
         FROM "chart" c JOIN "song" s ON s.id = c.song_id
        WHERE c.source IS NOT NULL`,
  );

  type Row = { setlistId: string; songId: string | null; artist: string; name: string };
  const rows: Row[] = [];
  const seen = new Set<string>(); // `${songId}|${setlistId}` dedupe
  const matchedWiki = new Set<string>(); // `${game}|${songId}` — a wiki song already placed

  // Resolve every wiki tracklist entry to a catalog songId UP FRONT so both loops below key on the
  // SAME identity. The chart loop used to test wiki membership by raw `song_key`, which misses a
  // feat.-artist attribution (wiki "Recession / Noelle LeBlanc" vs the catalog's "Recession (feat.
  // …) / Jeff Allen"): the chart then landed in `store` while the wiki row landed in `official`, so
  // the parent listed the song twice. Keyed on the RESOLVED songId the two agree, and the wiki's
  // placement (`official`) wins — `matchSong` is the single identity.
  const index = await buildCatalogIndex(client);
  const wikiSongIds = new Map<string, Set<string>>(); // game → catalog songIds its tracklist resolves to
  const wikiResolved = new Map<string, Map<string, string | null>>(); // game → wikiKey → songId|null
  for (const [game, wiki] of wikiByGame) {
    const ids = new Set<string>();
    const resolved = new Map<string, string | null>();
    for (const [key, song] of wiki) {
      const songId = matchSong(index, song.artist, song.name);
      resolved.set(key, songId);
      if (songId) ids.add(songId);
    }
    wikiSongIds.set(game, ids);
    wikiResolved.set(game, resolved);
  }

  for (const f of facts) {
    const sm = roleBySource.get(f.source);
    if (!sm) continue;
    const game = gameByName.get(sm.game);
    if (!game) continue;
    let role: string;
    if (game.category === "custom") role = "track";
    else if (wikiSongIds.get(sm.game)?.has(f.song_id)) {
      // The game's tracklist lists this song → an official disc track, not a store item.
      role = "official";
      matchedWiki.add(`${sm.game}|${f.song_id}`);
    } else role = storeKind(sm.role, wikiByGame.has(sm.game));
    const setlistId = idByKey.get(`${sm.game}|${role}`);
    if (!setlistId) continue;
    const dedupe = `${f.song_id}|${setlistId}`;
    if (seen.has(dedupe)) continue;
    seen.add(dedupe);
    rows.push({ setlistId, songId: f.song_id, artist: f.artist, name: f.name });
  }

  // A wiki song we don't have from the game's own source may still exist under another (a community
  // rip of a disc song) — those are `recovered` here. Anything the chart loop already placed into
  // `official` is skipped (no duplicate). Anything that resolves to nothing is a `missing` row: kept
  // as data, but the API hides uncharted entries (and they're excluded from song_count).
  let missing = 0;
  let recovered = 0;
  for (const [game, wiki] of wikiByGame) {
    const child = idByKey.get(`${game}|official`);
    if (!child) continue;
    const resolved = wikiResolved.get(game);
    for (const [key, song] of wiki) {
      const songId = resolved?.get(key) ?? null;
      if (!songId) {
        rows.push({
          setlistId: child,
          songId: null,
          artist: song.artist,
          name: song.name,
        });
        missing++;
        continue;
      }
      if (matchedWiki.has(`${game}|${songId}`)) continue; // the chart loop already placed it
      if (seen.has(`${songId}|${child}`)) continue;
      seen.add(`${songId}|${child}`);
      rows.push({ setlistId: child, songId, artist: song.artist, name: song.name });
      recovered++;
    }
  }

  // bulk insert
  const CHUNK = 2000;
  let inserted = 0;
  for (let i = 0; i < rows.length; i += CHUNK) {
    const slice = rows.slice(i, i + CHUNK);
    await client.query(
      `INSERT INTO "setlist_song" (id, setlist_id, artist, name, song_id, version, created_at, updated_at)
         SELECT 'sls_' || substr(replace(gen_random_uuid()::text,'-',''), 1, 24), u.setlist_id, u.artist, u.name, u.song_id, 1, now(), now()
           FROM unnest($1::text[], $2::text[], $3::text[], $4::text[]) AS u(setlist_id, artist, name, song_id)`,
      [
        slice.map((r) => r.setlistId),
        slice.map((r) => r.artist),
        slice.map((r) => r.name),
        slice.map((r) => r.songId),
      ],
    );
    inserted += slice.length;
  }

  // Denormalize counts (refreshed each build) so /v1/setlists stays cached reads.
  await refreshSetlistCounts(client);

  return {
    setlists: idByKey.size,
    setlistSongs: inserted,
    matched: rows.filter((r) => r.songId).length,
    missing,
    recovered,
  };
};
