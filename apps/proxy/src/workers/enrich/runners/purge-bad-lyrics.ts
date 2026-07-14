import type { PoolClient } from "pg";
import { logger } from "../../../logger/index.js";
import { source } from "../../../proteus/postgres/source.js";
import { lyricTitleMatches } from "../lyric-title-match.js";

// Re-audit every stored lyrics match against the (stricter) title guard and DELETE the ones that are a
// different RECORDING of the song — "(Japanese ver.)", "(Live)", "- Remaster" … Deleting the row (rather
// than marking it no_match) puts the song back in the worker's queue, so it re-queries and can still find
// the correct recording.
//   npx tsx src/workers/enrich/runners/purge-bad-lyrics.ts [--apply]

const APPLY = process.argv.includes("--apply");

await source.connect();
const client = await source.client<PoolClient>();

const { rows } = await client.query<{
  id: string;
  name: string;
  matched_title: string;
  source: string | null;
}>(
  `SELECT l.id, s.name, l.matched_title, l.source
     FROM "song_lyrics" l JOIN "song" s ON s.id = l.song_id
    WHERE l.status = 'matched' AND l.matched_title IS NOT NULL`,
);

const bad = rows.filter((r) => !lyricTitleMatches(r.name, r.matched_title));

for (const r of bad) {
  logger.warn("wrong recording — purging", {
    ours: r.name,
    matched: r.matched_title,
    via: r.source,
  });
}

if (APPLY && bad.length > 0) {
  await client.query(`DELETE FROM "song_lyrics" WHERE id = ANY($1)`, [
    bad.map((r) => r.id),
  ]);
}

client.release();
logger.info(APPLY ? "purged" : "dry run (pass --apply to delete)", {
  audited: rows.length,
  bad: bad.length,
});
process.exit(0);
