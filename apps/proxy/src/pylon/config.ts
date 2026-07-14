import { configuration } from "@lindorm/config";
import { z } from "zod";

// Each leaf is overridable from the environment. The env-var name is
// the schema path with each segment converted to CONSTANT_CASE and
// joined with "__":
//
//   server.port         → SERVER__PORT
//   postgres.url        → POSTGRES__URL
//   nodeEnv             → NODE_ENV (single segment, no separator)
//
// See config/default.yml for non-secret defaults you can edit.
export const config = configuration(
  {
    nodeEnv: z
      .enum(["production", "staging", "development", "test", "unknown"])
      .default("development"),
    server: z.object({ port: z.number() }),
    logger: z
      .object({
        level: z
          .enum(["error", "warn", "info", "verbose", "debug", "silly"])
          .default("info"),
        readable: z.boolean().default(false),
      })
      .prefault({}),
    postgres: z.object({
      url: z.string(),
      synchronize: z.boolean().default(false),
      migrations: z.boolean().default(false),
    }),
    redis: z.object({
      url: z.string(),
    }),
    // Cross-origin access for browser clients. OFF by default (prod is served same-origin behind
    // Caddy, so no CORS needed); dev turns it on so the web app on :5173 can call the proxy on
    // :53000. `allowOrigins` is "*" or a comma-separated allowlist — set real origins per-deploy via
    // CORS__ALLOW_ORIGINS. v1 is public + cookieless, so credentials stay off.
    cors: z
      .object({
        enabled: z.boolean().default(false),
        allowOrigins: z.string().default("*"),
      })
      .prefault({}),
    // The catalog ingest worker (enchor → Postgres). OFF by default so dev/test
    // never hit enchor; enable in the live service (WORKER__ENABLED=true). Its first
    // run on boot backfills the whole catalog, then it self-updates every `interval`.
    worker: z
      .object({
        enabled: z.boolean().default(false),
        interval: z.string().default("15m"),
      })
      .prefault({}),
    // Fortnite Festival workers — two independent LindormWorkers, decoupled from the enchor ingest.
    // `catalog` (append-only, `fortnite-festival`) retries matching the full Festival catalog against
    // our songs on a slow tick; `daily` (`fortnite-festival-daily`) polls the rotation feed often and
    // rebuilds only when the "free today" set actually changed. Both OFF by default (dev/test never
    // hit Epic); ON in production.yml. Feed URLs live in ingest-config.ts (INGEST__FESTIVAL__*).
    festival: z
      .object({
        catalog: z
          .object({
            enabled: z.boolean().default(false),
            interval: z.string().default("6h"),
          })
          .prefault({}),
        daily: z
          .object({
            enabled: z.boolean().default(false),
            interval: z.string().default("1h"),
          })
          .prefault({}),
      })
      .prefault({}),
    // enchor's file CDN base — the proxy builds all media URLs (art `<md5>.jpg`, downloads
    // `<md5>.sng`) from this so clients never hard-code it; swap to a CDN here.
    media: z
      .object({ baseUrl: z.string().default("https://files.enchor.us") })
      .prefault({}),
    // Our own image CDN — pylon serves `rootDir` at /cdn/* (self-hosted setlist cover art, etc.).
    // `rootDir` is the filesystem dir (relative → cwd = apps/proxy, or absolute for a mounted volume
    // via CDN__ROOT_DIR=/data/cdn). `baseUrl` is the PUBLIC origin the client reaches /cdn on — the
    // proxy prepends it to a stored relative `/cdn/...` artUrl so the client never builds it. Default
    // is the dev proxy; set CDN__BASE_URL to the public origin in prod (or "" if same-origin behind
    // the reverse proxy).
    cdn: z
      .object({
        rootDir: z.string().default("assets/cdn"),
        baseUrl: z.string().default("http://localhost:53000"),
      })
      .prefault({}),
    // Catalog enrichment workers (Deezer + Apple; keyless). OFF by default; each walks a batch of
    // songs/artists per interval, staying under the provider's rate limit.
    enrichment: z
      .object({
        deezer: z
          .object({
            enabled: z.boolean().default(false),
            interval: z.string().default("30m"),
            batchSize: z.number().default(100),
          })
          .prefault({}),
        apple: z
          .object({
            enabled: z.boolean().default(false),
            interval: z.string().default("30m"),
            batchSize: z.number().default(100),
          })
          .prefault({}),
        // Odesli/song.link aggregator — fills long-tail links (Tidal/Spotify/YouTube/
        // SoundCloud) we have no direct client for, seeded off a matched Apple/Deezer link. Best-
        // effort (coverage varies): a miss isn't terminal — `ttlDays` re-queries months later.
        odesli: z
          .object({
            enabled: z.boolean().default(false),
            interval: z.string().default("1h"),
            ttlDays: z.number().default(90),
            batchSize: z.number().default(100),
            // Optional keyed tier (free, from developers@song.link) — lifts the ~10/min keyless IP
            // cap. Set via ENRICHMENT__ODESLI__API_KEY; absent → runs keyless. Added as `?key=`.
            apiKey: z.string().optional(),
          })
          .prefault({}),
        // LRCLIB (lrclib.net) — free, keyless, community SYNCED lyrics; the source Bridge uses.
        // Song-level (see the SongLyrics entity). Donation-funded and rate-limit-free in practice, so
        // we self-pace conservatively rather than lean on it. A `no_match` is terminal (LRCLIB either
        // knows the track or doesn't), so `ttlDays` re-asks only occasionally as its corpus grows.
        lrclib: z
          .object({
            enabled: z.boolean().default(false),
            interval: z.string().default("30m"),
            ttlDays: z.number().default(90),
            batchSize: z.number().default(100),
          })
          .prefault({}),
        ttlDays: z.number().default(30),
        // Raw-capture dir for provider responses (host-namespaced, same tree as ingest's
        // `data/raw`), so a DB loss rebuilds from disk instead of re-hitting Deezer/Apple/Odesli.
        // `offline` replays from disk only — a miss throws instead of a live call.
        rawDir: z.string().default("data/raw"),
        offline: z.boolean().default(false),
      })
      .prefault({}),
  },
  { scope: import.meta.url },
);
