# Fretwork — TODO

Outstanding work + open threads. **Context may be cleared between tasks at any time** — so anything
unfinished, and every aside raised mid-task, gets a line here the moment it comes up, and survives the
clear. `CLAUDE.md` = durable project facts; **this file = what's still pending**. `.tmp/docs/worklog.md`
is the chronological _done_ + decisions history (read it after a compact to catch up).

Discipline: add a line as soon as a thread is raised; tick/delete it when done (move milestones to the
worklog). Keep it current — same reflex as committing.

## In-flight features

- **Static CDN `/cdn/*`** — ✅ route built + verified: `routes/cdn.ts` = `useStatic({ root:
resolve(config.cdn.rootDir), maxAge: "7d", visibility: "public" })`. Root is **configured**
  (`config.cdn.rootDir`, default `assets/cdn`, env `CDN__ROOT_DIR`); `resolve()` handles relative
  (→ cwd/apps/proxy) or absolute. Verified: default serves `apps/proxy/assets/cdn/`, and an absolute
  `CDN__ROOT_DIR=/tmp/…` serves straight from that path → the container volume-mount case works.
  **Remaining:**
  - [ ] **Prod storage** — either mount a volume + `CDN__ROOT_DIR=/data/cdn` (preferred), or commit
        images under `apps/proxy/assets/cdn/` and ensure that dir lands in the Docker runtime image.
  - ✅ **Setlist covers wired** — 25 game covers self-hosted (`games.json` → `/cdn/setlists/<slug>`,
    `cdnUrl()` + `config.cdn.baseUrl` build the URL at ingest; custom leaves honour covers too). GH
    Live + RB Blitz now have proper covers too; community leaves still collage. Rock Band Rivals was
    folded into the RB4 parent as its `dlc`→"Store" child (no standalone leaf). Set `CDN__BASE_URL`
    in prod.
  - Note: tsx-watch misses newly-_created_ route files — **restart the proxy dev server** to get
    `/cdn` on your running instance.
- [ ] **Download / Subscribe hidden on web** — mechanism ready (`DownloadButton` / `SubscribeButton`,
      `ChartTable` `onDownload?` / `onSubscribe?`). Wire `onDownload` in Electron; wire `onSubscribe`
      (+ the song-detail header song-level action on the pinned chart) once Phase-2 users/subscription land.

## Fortnite Festival: no standalone worker + the daily rotation can go stale

- The festival feeds ARE fetched — but by the **enchor ingest worker** (`WORKER__ENABLED`), not a
  dedicated worker. `workers/ingest/workers.ts` fetches `festival.sparkUrl` (Epic spark-tracks) +
  `festival.mirrorUrl` (FNFestival mirror) then runs `buildFestival`; config lives in
  `workers/ingest/ingest-config.ts` (`festival.sparkUrl`/`mirrorUrl`, env `INGEST__FESTIVAL__SPARK_URL`
  / `INGEST__FESTIVAL__MIRROR_URL`) — NOT the main `config.ts`, which is why it isn't obvious.
- [ ] **Gap**: that rebuild only fires when the ingest cycle loaded new/changed enchor charts
      (`loaded > 0`). The Fortnite **daily free rotation** changes daily independent of enchor, so on
      quiet days it goes stale. Decide: a dedicated festival worker on its own daily-ish cadence, OR
      decouple the festival refresh from `loaded > 0` so it runs every ingest cycle regardless. (The
      backfill also needs `WORKER__ENABLED=true` running for any of this to happen at all.)

## Enrichment: Odesli keyless is unusable for bulk (finding, 2026-07-08)

- Ran overnight; **Odesli 429'd continuously** even paced (8/min), tripping the 15min→6hr backoff
  and enriching ~nothing. Keyless ceiling behaves like a volume cap, not a simple rate — slower
  pacing won't rescue it. `SPACING.odesli` reverted to 10s + commented. **Real fix = an API key**
  (`ENRICHMENT__ODESLI__API_KEY`, free from developers@song.link). Left disabled keyless. Deezer +
  Apple at 80% pacing ran fine overnight.

## Replace Odesli for Napster + Tidal links (Odesli is useless keyless)

- [ ] Odesli enriched ~nothing overnight (77 links total) and keyless is a dead end. Find a better
      source for the **Napster** + **Tidal** links (the two long-tail providers we actually want).
      Candidate approaches: **direct keyed clients** per provider (mirror the Deezer/Apple client
      pattern, match by artist+name): Tidal API (OAuth client-credentials, has search) and Napster/
      RhapsodyAPI (apikey, has search). Or other aggregators (Songwhip, MusicBrainz streaming
      relations). Decide keyed-direct vs aggregator; keep the `SongLink(provider)` store + `embedUrl`
      plumbing (it's provider-agnostic). Odesli can stay as a keyed fallback if a key ever arrives.

## Search page restructure (raised mid-commit-sweep; UI polish)

- [ ] **`SearchPage` layout is unstructured + some controls are misaligned.** Rework the search
      page structure/spacing so the filter controls, sort, and results grid align cleanly (it grew
      organically as filters were added). Audit against the other pages' layout conventions. UI-only.

## Full i18n sweep (backlog)

- [ ] **Do a complete i18n pass over the whole app.** Many strings likely still hardcoded / using
      `defaultValue` fallbacks; audit every page + component for untranslated copy, ensure every key
      exists across all 12 locales. Do as a dedicated sweep, not piecemeal.

## Known gaps / optional

- [ ] **Live browser verification** — restart the proxy dev server (rebuilt contract + new
      `/songs/:id/preview` endpoint + narrow-chart list DTOs + cache/rate-limit change), then eyeball the
      client end-to-end (player, cards, 1/2/3 grid, MiniPlayer, detail).
- [ ] **/songs/:id completeness** — `setlists: []` and chart `versions: []` are still hardcoded empty;
      fill if the detail endpoint should truly carry _everything_.
- [ ] **Search array leanness** — search still returns full charts; could switch to the narrow
      `songCardChartSchema` like the browse lists (arrays-lean principle). Optional.
- [ ] **Pre-deploy responsive-pages audit** (also in CLAUDE.md backlog) — ChartTable is the known
      phone-width offender.

(Longer-horizon backlog — multi-country enrichment, "play this next", users/OIDC IdP — lives in CLAUDE.md.)
