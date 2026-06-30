import { fold, similarity, songKey } from "@fretwork/core";
import type { IProteusSource } from "@lindorm/proteus";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { PoolClient } from "pg";
import {
  Setlist,
  SetlistCategory,
  SetlistRole,
} from "../../../proteus/postgres/entities/index.js";

type Game = { slug: string; name: string; category: "game" | "custom" };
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
export const buildSetlists = async (source: IProteusSource): Promise<BuildResult> => {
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

  try {
    // Clean slate so re-runs are idempotent and never accumulate stale setlists.
    // (Charts/songs are untouched — only the derived setlist layer is rebuilt.)
    await client.query(`UPDATE "Chart" SET source_setlist_id = NULL`);
    await client.query(`DELETE FROM "SetlistSong"`);
    await client.query(`DELETE FROM "Setlist" WHERE parent_id IS NOT NULL`);
    await client.query(`DELETE FROM "Setlist"`);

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
            artUrl: null,
          },
        );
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
          artUrl: null,
        },
      );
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

    // ── Link charts: Chart.sourceSetlist = the game parent / community leaf ──
    for (const game of games) {
      const sources = sourceMap.filter((s) => s.game === game.name).map((s) => s.source);
      const target =
        game.category === "custom"
          ? idByKey.get(`${game.name}|track`)
          : idByKey.get(`${game.name}|`);
      if (!target || !sources.length) continue;
      await client.query(
        `UPDATE "Chart" SET source_setlist_id = $1 WHERE source = ANY($2::text[])`,
        [target, sources],
      );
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
         FROM "Chart" c JOIN "Song" s ON s.id = c.song_id
        WHERE c.source IS NOT NULL`,
    );

    type Row = { setlistId: string; songId: string | null; artist: string; name: string };
    const rows: Row[] = [];
    const seen = new Set<string>(); // `${songId}|${setlistId}` dedupe
    const matchedWiki = new Set<string>(); // `${game}|${songKey}` we resolved

    for (const f of facts) {
      const sm = roleBySource.get(f.source);
      if (!sm) continue;
      const game = gameByName.get(sm.game);
      if (!game) continue;
      let role: string;
      if (game.category === "custom") role = "track";
      else if (wikiByGame.get(sm.game)?.has(f.song_key)) {
        role = "official";
        matchedWiki.add(`${sm.game}|${f.song_key}`);
      } else role = storeKind(sm.role, wikiByGame.has(sm.game));
      const setlistId = idByKey.get(`${sm.game}|${role}`);
      if (!setlistId) continue;
      const dedupe = `${f.song_id}|${setlistId}`;
      if (seen.has(dedupe)) continue;
      seen.add(dedupe);
      rows.push({ setlistId, songId: f.song_id, artist: f.artist, name: f.name });
    }

    // Full-catalog index: a wiki song we don't have from the game's own source may
    // still exist under another (a community rip of a disc song). Match those too —
    // for a tracklist, "do we have this disc song" is what matters, not the rip's
    // source. songKey exact, then a conservative same-folded-artist fuzzy (>= 0.9).
    const { rows: allSongs } = await client.query<{
      id: string;
      song_key: string;
      artist: string;
      name: string;
    }>(`SELECT id, song_key, artist_credit artist, name FROM "Song"`);
    const idBySongKey = new Map(allSongs.map((s) => [s.song_key, s.id]));
    const idByFoldArtist = new Map<string, Array<{ name: string; songId: string }>>();
    for (const s of allSongs) {
      const fa = fold(s.artist);
      (idByFoldArtist.get(fa) ?? idByFoldArtist.set(fa, []).get(fa)!).push({
        name: fold(s.name),
        songId: s.id,
      });
    }

    let missing = 0;
    let recovered = 0;
    for (const [game, wiki] of wikiByGame) {
      const child = idByKey.get(`${game}|official`);
      if (!child) continue;
      for (const [key, song] of wiki) {
        if (matchedWiki.has(`${game}|${key}`)) continue;
        let songId = idBySongKey.get(key) ?? null;
        if (!songId) {
          const target = fold(song.name);
          for (const c of idByFoldArtist.get(fold(song.artist)) ?? []) {
            if (similarity(target, c.name) >= 0.9) {
              songId = c.songId;
              break;
            }
          }
        }
        if (songId && !seen.has(`${songId}|${child}`)) {
          seen.add(`${songId}|${child}`);
          rows.push({ setlistId: child, songId, artist: song.artist, name: song.name });
          recovered++;
        } else if (!songId) {
          rows.push({
            setlistId: child,
            songId: null,
            artist: song.artist,
            name: song.name,
          });
          missing++;
        }
      }
    }

    // bulk insert
    const CHUNK = 2000;
    let inserted = 0;
    for (let i = 0; i < rows.length; i += CHUNK) {
      const slice = rows.slice(i, i + CHUNK);
      await client.query(
        `INSERT INTO "SetlistSong" (id, setlist_id, artist, name, song_id, pack_id, version, created_at, updated_at)
         SELECT 'sls_' || substr(replace(gen_random_uuid()::text,'-',''), 1, 24), u.setlist_id, u.artist, u.name, u.song_id, NULL, 1, now(), now()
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

    // Denormalize counts (refreshed each build, like the browse dimensions):
    // children/leaves get their direct membership count; parents get the sum
    // across their children plus a child count. Backs /v1/setlists.
    await client.query(
      `UPDATE "Setlist" s SET song_count = COALESCE(sub.c, 0)
         FROM (SELECT setlist_id, count(*) c FROM "SetlistSong" GROUP BY setlist_id) sub
        WHERE s.id = sub.setlist_id`,
    );
    await client.query(
      `UPDATE "Setlist" p
          SET song_count = COALESCE(sub.c, 0), child_count = COALESCE(sub.n, 0)
         FROM (SELECT parent_id, sum(song_count) c, count(*) n
                 FROM "Setlist" WHERE parent_id IS NOT NULL GROUP BY parent_id) sub
        WHERE p.id = sub.parent_id`,
    );

    return {
      setlists: idByKey.size,
      setlistSongs: inserted,
      matched: rows.filter((r) => r.songId).length,
      missing,
      recovered,
    };
  } finally {
    client.release();
  }
};
