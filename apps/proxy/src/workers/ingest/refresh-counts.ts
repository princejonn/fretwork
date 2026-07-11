import type { IProteusSource } from "@lindorm/proteus";
import type { PoolClient } from "pg";
import { GenreAlbum, GenreArtist } from "../../proteus/postgres/entities/index.js";

// Each statement recomputes one denormalized count: target.column ← COUNT of the
// source rows grouped by the FK that points back to the target. Rows with no
// related source keep their @Default(0) (only Artist.album_count is ever 0, since
// every other dimension row is created from a row that references it).
const REFRESH_STATEMENTS: readonly string[] = [
  `UPDATE "artist" t SET song_count = c.n
     FROM (SELECT artist_id, COUNT(*) n FROM "song" GROUP BY artist_id) c
     WHERE c.artist_id = t.id`,
  `UPDATE "artist" t SET album_count = c.n
     FROM (SELECT artist_id, COUNT(*) n FROM "album" GROUP BY artist_id) c
     WHERE c.artist_id = t.id`,
  `UPDATE "album" t SET song_count = c.n
     FROM (SELECT album_id, COUNT(*) n FROM "song" WHERE album_id IS NOT NULL GROUP BY album_id) c
     WHERE c.album_id = t.id`,
  `UPDATE "genre" t SET song_count = c.n
     FROM (SELECT genre_id, COUNT(*) n FROM "song" WHERE genre_id IS NOT NULL GROUP BY genre_id) c
     WHERE c.genre_id = t.id`,
  `UPDATE "genre" t SET chart_count = c.n
     FROM (SELECT genre_id, COUNT(*) n FROM "chart" WHERE genre_id IS NOT NULL GROUP BY genre_id) c
     WHERE c.genre_id = t.id`,
  `UPDATE "song" t SET chart_count = c.n
     FROM (SELECT song_id, COUNT(*) n FROM "chart" GROUP BY song_id) c
     WHERE c.song_id = t.id`,
  `UPDATE "song" t SET last_modified_at = c.m
     FROM (SELECT song_id, MAX(modified_at) m FROM "chart" GROUP BY song_id) c
     WHERE c.song_id = t.id`,
  `UPDATE "author" t SET chart_count = c.n
     FROM (SELECT author_id, COUNT(*) n FROM "chart_author" GROUP BY author_id) c
     WHERE c.author_id = t.id`,
  // Representative art for artist/genre cards = the latest-by-year album's art.
  `UPDATE "artist" t SET art_url = c.url
     FROM (SELECT DISTINCT ON (artist_id) artist_id, art_url url FROM "album"
             WHERE art_url IS NOT NULL
             ORDER BY artist_id, year DESC NULLS LAST, id DESC) c
     WHERE c.artist_id = t.id`,
  `UPDATE "genre" t SET art_url = c.url
     FROM (SELECT DISTINCT ON (s.genre_id) s.genre_id, a.art_url url
             FROM "song" s JOIN "album" a ON a.id = s.album_id
             WHERE s.genre_id IS NOT NULL AND a.art_url IS NOT NULL
             ORDER BY s.genre_id, a.year DESC NULLS LAST, a.id DESC) c
     WHERE c.genre_id = t.id`,
];

const INSERT_CHUNK = 1000;

type GenreDimRow = { genre_id: string; dim_id: string; n: number };

// Aggregate songs into (genre, <dim>) pairs with the genre-scoped count. The
// dimension column is aliased to `dim_id` so both junctions share one row shape.
const genreDimCounts = async (
  client: PoolClient,
  dimColumn: "artist_id" | "album_id",
): Promise<GenreDimRow[]> => {
  const { rows } = await client.query<GenreDimRow>(
    `SELECT genre_id, ${dimColumn} AS dim_id, COUNT(*)::int AS n FROM "song"
       WHERE genre_id IS NOT NULL AND ${dimColumn} IS NOT NULL
       GROUP BY genre_id, ${dimColumn}`,
  );
  return rows;
};

const chunk = <T>(items: T[], size: number): T[][] => {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
};

// The junctions carry generated lindorm ids + version/timestamps, so they're
// populated through the repository (not raw INSERT…SELECT): truncate, then
// bulk-insert the aggregate rows in chunks.
const rebuildGenreJunctions = async (
  source: IProteusSource,
  client: PoolClient,
): Promise<void> => {
  await client.query(`TRUNCATE "GenreArtist"`);
  const artistRepo = source.repository(GenreArtist);
  for (const slice of chunk(await genreDimCounts(client, "artist_id"), INSERT_CHUNK)) {
    await artistRepo.insert(
      slice.map((row) =>
        artistRepo.create({
          genreId: row.genre_id,
          artistId: row.dim_id,
          songCount: row.n,
        }),
      ),
    );
  }

  await client.query(`TRUNCATE "GenreAlbum"`);
  const albumRepo = source.repository(GenreAlbum);
  for (const slice of chunk(await genreDimCounts(client, "album_id"), INSERT_CHUNK)) {
    await albumRepo.insert(
      slice.map((row) =>
        albumRepo.create({
          genreId: row.genre_id,
          albumId: row.dim_id,
          songCount: row.n,
        }),
      ),
    );
  }
};

/**
 * Recompute the denormalized dimension counts after a full load. The catalog is
 * read-only between loads (we only ingest from the upstream source), so these
 * stored counts stay accurate and are directly sortable in queries — unlike a
 * @RelationCount, which is recomputed per read and cannot be ordered by. Also
 * rebuilds the genre⇄artist/album junctions (genre-scoped counts) the same way.
 */
export const refreshCounts = async (source: IProteusSource): Promise<void> => {
  const client = await source.client<PoolClient>();
  try {
    for (const statement of REFRESH_STATEMENTS) {
      await client.query(statement);
    }
    await rebuildGenreJunctions(source, client);
  } finally {
    client.release();
  }
};
