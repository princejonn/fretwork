import type { ReadableTime } from "@lindorm/date";
import type { ILogger } from "@lindorm/logger";
import type { IProteusSource } from "@lindorm/proteus";
import { sleep } from "@lindorm/utils";
import { LindormWorker } from "@lindorm/worker";
import type { PoolClient } from "pg";
import { config } from "../../pylon/config.js";
import { logger } from "../../logger/index.js";
import { SongLink, SongLyrics } from "../../proteus/postgres/entities/index.js";
import { createAppleClient } from "./apple-client.js";
import { createDeezerClient } from "./deezer-client.js";
import type { LrclibRecord } from "./lrclib-client.js";
import { createLrclibClient } from "./lrclib-client.js";
import { lyricTitleMatches } from "./lyric-title-match.js";
import { isSongMatch } from "./match.js";
import { odesliCooldownMs } from "./odesli-backoff.js";
import { createOdesliClient } from "./odesli-client.js";

// One capture-enabled client per provider. Every response is written to (and replayed from)
// `enrichment.rawDir`, host-namespaced, so losing the DB rebuilds enrichment from local files
// instead of re-hammering Deezer/Apple/Odesli. Built once from config; enrichment is gated
// separately, so these stay idle when disabled. `logger` gives conduit its request/response/error
// auto-logging (so provider rate-limits surface with status + body, not just the worker's WARN).
const { rawDir, offline } = config.enrichment;
const deezerClient = createDeezerClient({ rawDir, offline, logger });
const appleClient = createAppleClient({ rawDir, offline, logger });
const odesliClient = createOdesliClient({
  rawDir,
  offline,
  logger,
  apiKey: config.enrichment.odesli.apiKey,
});
const lrclibClient = createLrclibClient({ rawDir, offline, logger });

// Per-request spacing (proactive throttle). Deezer + Apple run at ~80% of their burst limits for fast
// bulk enrichment: Deezer ~50/5s → 125ms (8/s); Apple ~20/min → 3.75s (16/min). Odesli is a different
// beast — KEYLESS it 429s far below its nominal ~10/min: observed paced at 8/min it 429'd
// continuously overnight, tripping the 15min→6hr backoff (odesliCooldownMs) and enriching almost
// nothing. Slower pacing doesn't rescue it (the ceiling behaves like a volume cap, not a simple
// rate) — the real fix is an API key (ENRICHMENT__ODESLI__API_KEY); leave Odesli disabled keyless for
// bulk. Value kept conservative regardless. Batches never overlap (the worker waits `interval` after
// each run completes), so this per-request rate is the only limiter that matters.
// LRCLIB publishes no hard rate limit but is donation-funded and asks clients to be gentle, so we
// self-pace at a deliberate 2/s rather than probe for a ceiling. A song costs 1 request on an exact
// hit, 2 when it falls back to /search.
const SPACING = { deezer: 125, apple: 3_750, odesli: 10_000, lrclib: 500 } as const;
const ATTEMPT_CAP = 5; // stop retrying an `error` row after this many tries

// A provider album cover replaces the enchor default on the song's album (and its sibling songs),
// or the song itself for an album-less single. `over` is the SQL predicate of what we may
// overwrite — Deezer upgrades enchor; Apple upgrades enchor + Deezer (it outranks Deezer). We never
// downgrade a same-or-higher provider cover.
const OVER_ENCHOR = `art_url IS NULL OR art_url LIKE '${config.media.baseUrl}%'`;
const OVER_ENCHOR_DEEZER = `${OVER_ENCHOR} OR art_url LIKE '%dzcdn.net%'`;

const setCover = async (
  client: PoolClient,
  song: SongRow,
  cover: string | null,
  over: string,
): Promise<void> => {
  if (!cover) return;
  if (song.album_id) {
    await client.query(`UPDATE "album" SET art_url = $1 WHERE id = $2 AND (${over})`, [
      cover,
      song.album_id,
    ]);
    await client.query(
      `UPDATE "song" SET art_url = $1 WHERE album_id = $2 AND (${over})`,
      [cover, song.album_id],
    );
  } else {
    await client.query(`UPDATE "song" SET art_url = $1 WHERE id = $2 AND (${over})`, [
      cover,
      song.id,
    ]);
  }
};

// Odesli soft-throttles by IP (429 TOO_MANY_REQUESTS, no `Retry-After`) — once throttled it 429s the
// first call of every cycle, so we cool down ACROSS cycles (see odesli-backoff). Odesli-only
// (Deezer/Apple aren't throttled). Process-local state; the pure cooldown curve is `odesliCooldownMs`.
let odesliCooldownUntil = 0;
let odesliBackoff = 0;

/** A rate-limit response (403/429) is the signal to pause the batch, whatever the exact limit is. */
const isRateLimited = (error: unknown): boolean => {
  const e = error as {
    status?: number;
    statusCode?: number;
    response?: { status?: number };
  };
  const status = e?.status ?? e?.statusCode ?? e?.response?.status;
  return status === 403 || status === 429;
};

type SongRow = {
  id: string;
  artist_credit: string;
  name: string;
  album_id: string | null;
  prior_attempts: number;
};

/** Songs needing enrichment for `provider`: no link yet, or an `error` under the retry cap.
 *  `matched`/`no_match` are terminal (links are stable, so we never re-enrich). Setlist songs first
 *  (the curated/official catalog we care about most), then most-charted. */
const readSongBatch = async (
  source: IProteusSource,
  provider: string,
  limit: number,
): Promise<SongRow[]> => {
  const client = await source.client<PoolClient>();
  try {
    const { rows } = await client.query<SongRow>(
      `SELECT s.id, s.artist_credit, s.name, s.album_id, COALESCE(l.attempts, 0) AS prior_attempts
         FROM "song" s
         LEFT JOIN "song_link" l ON l.song_id = s.id AND l.provider = $1
        WHERE s.chart_count > 0
          AND (l.id IS NULL OR (l.status = 'error' AND l.attempts < $2))
        ORDER BY (EXISTS (SELECT 1 FROM "setlist_song" ss WHERE ss.song_id = s.id)) DESC,
                 s.popularity DESC,
                 s.chart_count DESC
        LIMIT $3`,
      [provider, ATTEMPT_CAP, limit],
    );
    return rows;
  } finally {
    client.release();
  }
};

/** Upsert one SongLink (conflict on song+provider), bumping attempts + stamping enrichedAt. */
const writeSongLink = async (
  source: IProteusSource,
  link: {
    songId: string;
    provider: string;
    url: string | null;
    externalId: string | null;
    previewUrl: string | null;
    status: "matched" | "no_match" | "error";
    priorAttempts: number;
    /** Storefront the link was resolved for. Omitted → "US" (the only storefront we query today);
     *  the future multi-country path passes the queried country here. */
    country?: string;
  },
): Promise<void> => {
  const repo = source.repository(SongLink);
  await repo.upsert(
    repo.create({
      songId: link.songId,
      provider: link.provider,
      url: link.url,
      externalId: link.externalId,
      previewUrl: link.previewUrl,
      country: link.country ?? "US",
      status: link.status,
      attempts: link.priorAttempts + 1,
      enrichedAt: new Date(),
    }),
    { conflictOn: ["songId", "provider"] },
  );
};

/** Deezer artist images (single-provider, so state lives on the Artist row). */
export const enrichDeezerArtists = async (
  source: IProteusSource,
  logger: ILogger,
  batchSize: number,
): Promise<number> => {
  const client = await source.client<PoolClient>();
  let done = 0;
  try {
    const { rows } = await client.query<{ id: string; name: string }>(
      `SELECT a.id, a.name FROM "artist" a
        WHERE a.enriched_at IS NULL AND a.enrich_attempts < $1
        ORDER BY (EXISTS (SELECT 1 FROM "song" so
                            JOIN "setlist_song" ss ON ss.song_id = so.id
                           WHERE so.artist_id = a.id)) DESC,
                 a.popularity DESC,
                 a.song_count DESC
        LIMIT $2`,
      [ATTEMPT_CAP, batchSize],
    );
    for (const artist of rows) {
      try {
        const hit = await deezerClient.searchArtist(artist.name);
        // success (match or confirmed no-match) → stamp enrichedAt so we don't re-attempt.
        await client.query(
          `UPDATE "artist" SET artist_image_url = $1, enriched_at = now(),
                  enrich_attempts = enrich_attempts + 1 WHERE id = $2`,
          [hit?.picture_xl ?? null, artist.id],
        );
        done++;
        if (!deezerClient.fromCache()) await sleep(SPACING.deezer);
      } catch (error) {
        // error → leave enrichedAt null (retry next cycle) but count the attempt.
        await client.query(
          `UPDATE "artist" SET enrich_attempts = enrich_attempts + 1 WHERE id = $1`,
          [artist.id],
        );
        if (isRateLimited(error)) {
          logger.warn("deezer artist search rate-limited; pausing batch");
          break;
        }
      }
    }
  } finally {
    client.release();
  }
  return done;
};

/** Deezer per-song link (link + track id; the embed handles playback, so no stored preview). */
export const enrichDeezerSongs = async (
  source: IProteusSource,
  logger: ILogger,
  batchSize: number,
): Promise<number> => {
  const songs = await readSongBatch(source, "deezer", batchSize);
  const client = await source.client<PoolClient>();
  let done = 0;
  for (const song of songs) {
    try {
      const hit = (await deezerClient.searchTrack(song.artist_credit, song.name)).find(
        (c) =>
          isSongMatch(
            { artist: song.artist_credit, name: song.name },
            { artist: c.artist.name, title: c.title },
          ),
      );
      await writeSongLink(source, {
        songId: song.id,
        provider: "deezer",
        url: hit?.link ?? null,
        externalId: hit ? String(hit.id) : null,
        previewUrl: null,
        status: hit ? "matched" : "no_match",
        priorAttempts: song.prior_attempts,
      });
      if (hit) await setCover(client, song, hit.album?.cover_xl ?? null, OVER_ENCHOR);
      done++;
      if (!deezerClient.fromCache()) await sleep(SPACING.deezer);
    } catch (error) {
      await writeSongLink(source, {
        songId: song.id,
        provider: "deezer",
        url: null,
        externalId: null,
        previewUrl: null,
        status: "error",
        priorAttempts: song.prior_attempts,
      });
      if (isRateLimited(error)) {
        logger.warn("deezer track search rate-limited; pausing batch");
        break;
      }
    }
  }
  client.release();
  return done;
};

/** Apple per-song: appleMusic link (+ preview) always on match, plus a conditional iTunes Store
 *  link when the track is purchasable (`trackPrice >= 0`). Cursor tracks `appleMusic`. */
export const enrichAppleSongs = async (
  source: IProteusSource,
  logger: ILogger,
  batchSize: number,
): Promise<number> => {
  const songs = await readSongBatch(source, "appleMusic", batchSize);
  const client = await source.client<PoolClient>();
  let done = 0;
  for (const song of songs) {
    try {
      const hit = (await appleClient.searchSong(song.artist_credit, song.name)).find(
        (c) =>
          isSongMatch(
            { artist: song.artist_credit, name: song.name },
            { artist: c.artistName, title: c.trackName },
          ),
      );
      await writeSongLink(source, {
        songId: song.id,
        provider: "appleMusic",
        url: hit?.trackViewUrl ?? null,
        externalId: hit ? String(hit.trackId) : null,
        previewUrl: hit?.previewUrl ?? null,
        status: hit ? "matched" : "no_match",
        priorAttempts: song.prior_attempts,
      });
      if (hit && hit.trackPrice != null && hit.trackPrice >= 0) {
        await writeSongLink(source, {
          songId: song.id,
          provider: "itunes",
          url: hit.trackViewUrl,
          externalId: String(hit.trackId),
          previewUrl: null,
          status: "matched",
          priorAttempts: 0,
        });
      }
      if (hit)
        await setCover(
          client,
          song,
          hit.artworkUrl100?.replace("100x100", "600x600") ?? null,
          OVER_ENCHOR_DEEZER,
        );
      done++;
      if (!appleClient.fromCache()) await sleep(SPACING.apple);
    } catch (error) {
      await writeSongLink(source, {
        songId: song.id,
        provider: "appleMusic",
        url: null,
        externalId: null,
        previewUrl: null,
        status: "error",
        priorAttempts: song.prior_attempts,
      });
      if (isRateLimited(error)) {
        logger.warn("apple search rate-limited; pausing batch");
        break;
      }
    }
  }
  client.release();
  return done;
};

type OdesliRow = { id: string; seed_url: string; prior_attempts: number };

/** Songs due for an Odesli pass: a matched Apple/Deezer link exists to SEED from, and either no
 *  `odesli` sentinel yet, an `error` sentinel under the cap, or a `matched` sentinel gone stale
 *  (older than `ttlDays` — Odesli coverage grows over time, so we re-query months later). Apple is
 *  the preferred seed (best-connected in Odesli's graph), Deezer the fallback. Popular first. */
const readOdesliBatch = async (
  source: IProteusSource,
  ttlDays: number,
  limit: number,
): Promise<OdesliRow[]> => {
  const client = await source.client<PoolClient>();
  try {
    const { rows } = await client.query<OdesliRow>(
      `SELECT s.id, COALESCE(am.url, dz.url) AS seed_url, COALESCE(o.attempts, 0) AS prior_attempts
         FROM "song" s
         LEFT JOIN "song_link" o  ON o.song_id = s.id AND o.provider = 'odesli'
         LEFT JOIN "song_link" am ON am.song_id = s.id AND am.provider = 'appleMusic' AND am.status = 'matched'
         LEFT JOIN "song_link" dz ON dz.song_id = s.id AND dz.provider = 'deezer'     AND dz.status = 'matched'
        WHERE s.chart_count > 0
          AND (am.url IS NOT NULL OR dz.url IS NOT NULL)
          AND (o.id IS NULL
               OR (o.status = 'error'   AND o.attempts < $1)
               OR (o.status = 'matched' AND o.enriched_at < now() - ($2 * interval '1 day')))
        ORDER BY (EXISTS (SELECT 1 FROM "setlist_song" ss WHERE ss.song_id = s.id)) DESC,
                 s.popularity DESC,
                 s.chart_count DESC
        LIMIT $3`,
      [ATTEMPT_CAP, ttlDays, limit],
    );
    return rows;
  } finally {
    client.release();
  }
};

/** Odesli fan-out: one lookup per song seeds the long-tail providers (Tidal/Spotify/YouTube/
 *  SoundCloud) we have no direct client for — link-only (no embed/preview). The `odesli`
 *  sentinel row is the per-song cursor; found provider rows are terminal until the sentinel restales
 *  and we re-query. A miss just leaves fewer rows — never throws the batch. */
export const enrichOdesliSongs = async (
  source: IProteusSource,
  logger: ILogger,
  batchSize: number,
  ttlDays: number,
): Promise<{ songs: number; links: number; rateLimited: boolean }> => {
  const songs = await readOdesliBatch(source, ttlDays, batchSize);
  let done = 0;
  let links = 0;
  let rateLimited = false;
  for (const song of songs) {
    try {
      for (const link of await odesliClient.lookup(song.seed_url)) {
        await writeSongLink(source, {
          songId: song.id,
          provider: link.provider,
          url: link.url,
          externalId: link.externalId,
          previewUrl: null,
          status: "matched",
          priorAttempts: 0,
        });
        links++;
      }
      // Success (even with 0 found) stamps the sentinel so we only re-query after `ttlDays`.
      await writeSongLink(source, {
        songId: song.id,
        provider: "odesli",
        url: null,
        externalId: null,
        previewUrl: null,
        status: "matched",
        priorAttempts: song.prior_attempts,
      });
      done++;
      if (!odesliClient.fromCache()) await sleep(SPACING.odesli);
    } catch (error) {
      await writeSongLink(source, {
        songId: song.id,
        provider: "odesli",
        url: null,
        externalId: null,
        previewUrl: null,
        status: "error",
        priorAttempts: song.prior_attempts,
      });
      if (isRateLimited(error)) {
        logger.warn("odesli lookup rate-limited; pausing batch");
        rateLimited = true;
        break;
      }
    }
  }
  return { songs: done, links, rateLimited };
};

type LyricsRow = {
  id: string;
  artist_credit: string;
  name: string;
  /** Median length (seconds) over the song's charts — LRCLIB's duration disambiguator. Charts of one
   *  song normally share the audio; the median shrugs off a single odd cut. Null if no chart has one. */
  duration: number | null;
  prior_attempts: number;
};

/** Batch ordering. `priority` = what production wants (settle the songs people actually play first).
 *  `random` exists for the coverage probe: a priority-ordered sample is all head and would flatter the
 *  hit rate, so an honest catalog-wide estimate has to sample the lyric-less population uniformly. */
export type LyricsOrder = "priority" | "random";

const LYRICS_ORDER: Record<LyricsOrder, string> = {
  priority: `(EXISTS (SELECT 1 FROM "setlist_song" ss WHERE ss.song_id = s.id)) DESC,
             s.popularity DESC,
             s.chart_count DESC`,
  random: "random()",
};

/** Songs due a lyrics pass: at least ONE chart carries no lyrics (the addressable set — a song whose
 *  every chart already has them needs nothing), and we haven't settled it yet. `matched` is terminal;
 *  a `no_match` re-asks after `ttlDays` (LRCLIB's corpus grows); an `error` retries under the cap. */
const readLyricsBatch = async (
  source: IProteusSource,
  ttlDays: number,
  limit: number,
  order: LyricsOrder,
  /** Restrict to these songs. The queue is catalog-wide and popularity-first, so a specific set of
   *  songs (e.g. exactly the lyric-less charts in one user's library) would otherwise wait behind
   *  ~35k others. Undefined = the normal catalog-wide queue. */
  onlySongIds?: string[],
): Promise<LyricsRow[]> => {
  const client = await source.client<PoolClient>();
  try {
    const { rows } = await client.query<LyricsRow>(
      `SELECT s.id, s.artist_credit, s.name, COALESCE(l.attempts, 0) AS prior_attempts,
              (SELECT percentile_cont(0.5) WITHIN GROUP (ORDER BY c.length_sec)
                 FROM "chart" c
                WHERE c.song_id = s.id AND c.length_sec IS NOT NULL) AS duration
         FROM "song" s
         LEFT JOIN "song_lyrics" l ON l.song_id = s.id
        WHERE s.chart_count > 0
          AND EXISTS (SELECT 1 FROM "chart" c WHERE c.song_id = s.id AND c.has_lyrics = false)
          AND ($4::text[] IS NULL OR s.id = ANY($4))
          AND (l.id IS NULL
               OR (l.status = 'error'    AND l.attempts < $1)
               OR (l.status = 'no_match' AND l.enriched_at < now() - ($2 * interval '1 day')))
        ORDER BY ${LYRICS_ORDER[order]}
        LIMIT $3`,
      [ATTEMPT_CAP, ttlDays, limit, onlySongIds ?? null],
    );
    return rows;
  } finally {
    client.release();
  }
};

/** Upsert one SongLyrics row (conflict on song), bumping attempts + stamping enrichedAt. */
const writeSongLyrics = async (
  source: IProteusSource,
  row: {
    songId: string;
    record: LrclibRecord | null;
    source: "get" | "search" | null;
    status: "matched" | "no_match" | "error";
    priorAttempts: number;
  },
): Promise<void> => {
  const repo = source.repository(SongLyrics);
  await repo.upsert(
    repo.create({
      songId: row.songId,
      lrclibId: row.record?.id ?? null,
      syncedLyrics: row.record?.syncedLyrics ?? null,
      plainLyrics: row.record?.plainLyrics ?? null,
      instrumental: row.record?.instrumental ?? false,
      duration: row.record?.duration != null ? Math.round(row.record.duration) : null,
      matchedArtist: row.record?.artistName ?? null,
      matchedTitle: row.record?.trackName ?? null,
      source: row.source,
      status: row.status,
      attempts: row.priorAttempts + 1,
      enrichedAt: new Date(),
    }),
    { conflictOn: ["songId"] },
  );
};

/** Best `/search` candidate for a song: it must plausibly BE the song (same fold-normalized title +
 *  primary artist we use for Deezer/Apple), must be the same RECORDING (`lyricTitleMatches` — no
 *  "(Japanese ver.)"/"(Live)"/"- Remaster", which carry different words), and must actually carry synced
 *  lyrics — a plain-lyrics-only or instrumental hit is no use to an injector. Ties break on closest
 *  duration to our chart. */
export const pickLyricsCandidate = (
  song: { artist: string; name: string; duration: number | null },
  candidates: LrclibRecord[],
): LrclibRecord | null => {
  const viable = candidates.filter(
    (c) =>
      !!c.syncedLyrics &&
      !c.instrumental &&
      isSongMatch(
        { artist: song.artist, name: song.name },
        { artist: c.artistName, title: c.trackName },
      ) &&
      lyricTitleMatches(song.name, c.trackName),
  );
  if (!viable.length) return null;
  if (song.duration == null) return viable[0];
  // Closest duration wins; a candidate with no duration sorts last.
  const distance = (c: LrclibRecord): number =>
    c.duration == null ? Number.MAX_SAFE_INTEGER : Math.abs(c.duration - song.duration!);
  return viable.reduce((best, c) => (distance(c) < distance(best) ? c : best));
};

/**
 * LRCLIB lyrics per song. Two tiers: an exact `/get` (artist + title + duration), then a `/search`
 * fallback validated through `isSongMatch` for the (common) case where a chart's credit doesn't line
 * up with the commercial release. Album is deliberately NOT sent to `/get` — enchor's album metadata
 * is often absent or wrong on customs, so it would only manufacture false 404s.
 *
 * An instrumental or plain-lyrics-only hit is still a `matched` row (we identified the track
 * correctly), just one an injector can't use — `synced_lyrics IS NOT NULL` is the column that says
 * "injectable", and keeping the distinction makes the coverage numbers honest.
 */
export const enrichLyrics = async (
  source: IProteusSource,
  logger: ILogger,
  batchSize: number,
  ttlDays: number,
  order: LyricsOrder = "priority",
  onlySongIds?: string[],
): Promise<{ songs: number; synced: number; unusable: number; missed: number }> => {
  const songs = await readLyricsBatch(source, ttlDays, batchSize, order, onlySongIds);
  let done = 0;
  let synced = 0;
  let unusable = 0;
  let missed = 0;

  for (const song of songs) {
    try {
      // Tier 1 — exact. LRCLIB tolerates ±2s on duration; a mismatch is a clean 404, not an error.
      // Even here the returned track can be a different RECORDING of the same title (LRCLIB matches
      // titles loosely), so it faces the same guard: wrong-language/live/remaster words are worse than
      // none. A rejected record falls through to the search tier, which may still find the real one.
      let record = await lrclibClient.get(
        song.artist_credit,
        song.name,
        null,
        song.duration,
      );
      if (record && !lyricTitleMatches(song.name, record.trackName)) record = null;
      let matchedVia: "get" | "search" | null = record ? "get" : null;
      if (!lrclibClient.fromCache()) await sleep(SPACING.lrclib);

      // Tier 2 — fuzzy. Only worth a second request when the exact lookup found nothing.
      if (!record) {
        const candidates = await lrclibClient.search(song.artist_credit, song.name);
        record = pickLyricsCandidate(
          { artist: song.artist_credit, name: song.name, duration: song.duration },
          candidates,
        );
        matchedVia = record ? "search" : null;
        if (!lrclibClient.fromCache()) await sleep(SPACING.lrclib);
      }

      await writeSongLyrics(source, {
        songId: song.id,
        record,
        source: matchedVia,
        status: record ? "matched" : "no_match",
        priorAttempts: song.prior_attempts,
      });

      if (!record) missed++;
      else if (record.syncedLyrics && !record.instrumental) synced++;
      else unusable++;
      done++;
    } catch (error) {
      await writeSongLyrics(source, {
        songId: song.id,
        record: null,
        source: null,
        status: "error",
        priorAttempts: song.prior_attempts,
      });
      if (isRateLimited(error)) {
        logger.warn("lrclib rate-limited; pausing batch");
        break;
      }
    }
  }
  return { songs: done, synced, unusable, missed };
};

const createDeezerWorker = (
  source: IProteusSource,
  logger: ILogger,
  interval: string,
  batchSize: number,
): LindormWorker =>
  new LindormWorker({
    alias: "enrich-deezer",
    logger,
    interval: interval as ReadableTime | number,
    jitter: "30s",
    callbackTimeout: "1h",
    callback: async (ctx) => {
      const artists = await enrichDeezerArtists(source, ctx.logger, batchSize);
      const songs = await enrichDeezerSongs(source, ctx.logger, batchSize);
      ctx.logger.info("deezer enrichment cycle", { artists, songs });
    },
  });

const createAppleWorker = (
  source: IProteusSource,
  logger: ILogger,
  interval: string,
  batchSize: number,
): LindormWorker =>
  new LindormWorker({
    alias: "enrich-apple",
    logger,
    interval: interval as ReadableTime | number,
    jitter: "30s",
    callbackTimeout: "1h",
    callback: async (ctx) => {
      const songs = await enrichAppleSongs(source, ctx.logger, batchSize);
      ctx.logger.info("apple enrichment cycle", { songs });
    },
  });

const createOdesliWorker = (
  source: IProteusSource,
  logger: ILogger,
  interval: string,
  batchSize: number,
  ttlDays: number,
): LindormWorker =>
  new LindormWorker({
    alias: "enrich-odesli",
    logger,
    interval: interval as ReadableTime | number,
    jitter: "30s",
    callbackTimeout: "1h",
    callback: async (ctx) => {
      if (Date.now() < odesliCooldownUntil) {
        ctx.logger.info("odesli cooling down; skipping cycle", {
          until: new Date(odesliCooldownUntil).toISOString(),
        });
        return;
      }
      const { songs, links, rateLimited } = await enrichOdesliSongs(
        source,
        ctx.logger,
        batchSize,
        ttlDays,
      );
      if (rateLimited) {
        const wait = odesliCooldownMs(odesliBackoff);
        odesliCooldownUntil = Date.now() + wait;
        odesliBackoff += 1;
        ctx.logger.warn("odesli rate-limited; backing off", {
          waitMinutes: Math.round(wait / 60_000),
          consecutive: odesliBackoff,
        });
      } else {
        odesliBackoff = 0;
      }
      ctx.logger.info("odesli enrichment cycle", { songs, links });
    },
  });

const createLyricsWorker = (
  source: IProteusSource,
  logger: ILogger,
  interval: string,
  batchSize: number,
  ttlDays: number,
): LindormWorker =>
  new LindormWorker({
    alias: "enrich-lyrics",
    logger,
    interval: interval as ReadableTime | number,
    jitter: "30s",
    callbackTimeout: "1h",
    callback: async (ctx) => {
      const { songs, synced, unusable, missed } = await enrichLyrics(
        source,
        ctx.logger,
        batchSize,
        ttlDays,
      );
      ctx.logger.info("lyrics enrichment cycle", { songs, synced, unusable, missed });
    },
  });

/** The enabled enrichment workers, for `pylon.workers`. Each is gated by config + self-throttles. */
export const buildEnrichWorkers = (
  source: IProteusSource,
  logger: ILogger,
): LindormWorker[] => {
  const { deezer, apple, odesli, lrclib } = config.enrichment;
  const workers: LindormWorker[] = [];
  if (deezer.enabled)
    workers.push(createDeezerWorker(source, logger, deezer.interval, deezer.batchSize));
  if (apple.enabled)
    workers.push(createAppleWorker(source, logger, apple.interval, apple.batchSize));
  if (odesli.enabled)
    workers.push(
      createOdesliWorker(
        source,
        logger,
        odesli.interval,
        odesli.batchSize,
        odesli.ttlDays,
      ),
    );
  if (lrclib.enabled)
    workers.push(
      createLyricsWorker(
        source,
        logger,
        lrclib.interval,
        lrclib.batchSize,
        lrclib.ttlDays,
      ),
    );
  return workers;
};
