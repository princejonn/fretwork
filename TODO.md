# Fretwork — TODO

Outstanding work + open threads. **Context may be cleared between tasks at any time** — so anything
unfinished, and every aside raised mid-task, gets a line here the moment it comes up, and survives the
clear. `CLAUDE.md` = durable project facts; **this file = what's still pending**. `.tmp/docs/worklog.md`
is the chronological _done_ + decisions history (read it after a compact to catch up).

Discipline: add a line as soon as a thread is raised; tick/delete it when done (move milestones to the
worklog). Keep it current — same reflex as committing.

## Commit sweep — the big one

The entire client feature arc from recent sessions is **UNCOMMITTED** (song card + global player +
MiniPlayer, detail-rich / lean-array song DTOs, theme switcher, 1/2/3 song grid, 20-step pagination,
pylon cache/rate-limit gating, download/subscribe buttons, CoverCollage layouts…). Before committing:

- [ ] **Tests + stories** (deferred per the "tests at commit time" rule) — write/update, then run
      `turbo typecheck lint test` + storybook build green. Known stale/broken:
  - ui: `PlayerProvider.test` (new `loadTrack` signature), `MiniPlayer` test/stories (`provider`),
    `ListenSection` test/stories (previewUrl/showPreview removed), `CoverCollage.test` (2/3 layouts),
    `ChartTable` tests (`onDownload` optional + download/subscribe), `SongCard` tests.
  - proxy: browse handler tests (now call `loadSongCardData` → mock the session), rate-limit test
    (now prod-only), anything asserting the old 256 page-size cap.
- [ ] **Stage source only** — never the `@lindorm` `file:` manifests (root `package.json`,
      `apps/proxy/package.json`, `package-lock.json`). `packages/platform/package.json` gained a real
      `@fretwork/contract` dep → that one IS committable.
- [ ] Split into logical commits; lowercase subjects (commitlint), no attribution.

## In-flight features

- **Static CDN `/cdn/*`** — ✅ route built + verified: `routes/cdn.ts` = `useStatic({ root:
resolve(config.cdn.rootDir), maxAge: "7d", visibility: "public" })`. Root is **configured**
  (`config.cdn.rootDir`, default `assets/cdn`, env `CDN__ROOT_DIR`); `resolve()` handles relative
  (→ cwd/apps/proxy) or absolute. Verified: default serves `apps/proxy/assets/cdn/`, and an absolute
  `CDN__ROOT_DIR=/tmp/…` serves straight from that path → the container volume-mount case works.
  **Remaining:**
  - [ ] **Prod storage** — either mount a volume + `CDN__ROOT_DIR=/data/cdn` (preferred), or commit
        images under `apps/proxy/assets/cdn/` and ensure that dir lands in the Docker runtime image.
  - ✅ **Setlist covers wired** — 24 game covers self-hosted (`games.json` → `/cdn/setlists/<slug>`,
    `cdnUrl()` + `config.cdn.baseUrl` build the URL at ingest; custom leaves honour covers too). DB
    rebuilt: 24 setlists on `/cdn`, GH Live/RB Blitz/community → collage. Set `CDN__BASE_URL` in prod.
  - [ ] Optional: hunt covers for the remaining boxless official ones if desired (GH Live wide logo,
        RB Blitz digital) — currently collage, which is fine.
  - Note: tsx-watch misses newly-_created_ route files — **restart the proxy dev server** to get
    `/cdn` on your running instance.
- [ ] **Download / Subscribe hidden on web** — mechanism ready (`DownloadButton` / `SubscribeButton`,
      `ChartTable` `onDownload?` / `onSubscribe?`). Wire `onDownload` in Electron; wire `onSubscribe`
      (+ the song-detail header song-level action on the pinned chart) once Phase-2 users/subscription land.

## Next feature — difficulty on cards + as a settings "require" filter

Raised mid-commit-sweep; do AFTER the current tests+commit task.

- [ ] **Show the primary chart's difficulty on the song card** — the compact tier badge (e.g. `EMHX`
      / `HX` / `X`) alongside the instrument icons. Needs the narrow card chart (`songCardChartSchema`)
      to carry per-chart difficulty info (which tiers the chart offers), so it must be resolved by
      `loadSongCardData` like instruments/authors already are, and shown on the card + in the pick.
- [ ] **Difficulty becomes part of the pick calculation** — a new **settings "require"** for
      difficulty. Semantics: if the user REQUIRES "hard", a chart that offers ONLY "expert" (and not
      hard) does NOT satisfy → filter it out (same shape as `satisfiesRequired` for instruments in
      `pick-best-chart.ts`). So it's a hard filter, not just a ranking tiebreak. Decide: is "require
      hard" satisfied by a chart that offers hard-or-easier, hard-or-harder, or exactly-hard? (User's
      example — require hard, chart offers only expert → excluded — implies the required tier must
      actually be present/reachable, NOT that harder counts.) Wire into `SettingsStore` + the pick +
      `downloadInstruments`/`buildChartRows`, and surface the control on `SettingsPage`.

## Search page restructure (raised mid-commit-sweep; UI polish)

- [ ] **`SearchPage` layout is unstructured + some controls are misaligned.** Rework the search
      page structure/spacing so the filter controls, sort, and results grid align cleanly (it grew
      organically as filters were added). Audit against the other pages' layout conventions. UI-only.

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
