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

## ✅ DONE (uncommitted) — difficulty on cards + settings "require" filter

Built + fully verified (typecheck/lint/test/storybook green), NOT yet committed.

- Per-instrument difficulty tiers now flow on every chart DTO (`chartInstrumentSchema` +
  `songCardChartSchema` gained `difficulties[]`; `DIFFICULTY_ORDER` constant); `loadSongCardData` +
  `projectSongs` load `ChartDifficulty` and attach canonical E→M→H→X tiers per instrument.
- `SongCard` shows an aggregate `DifficultyBadge` ("EMHX"/"HX"/"X") for the picked chart; the
  `SongCardContainer` now takes `charts` and derives instruments + difficulty via `useSongCardChart`
  (`downloadCardChart`); all pages pass `charts={…}`.
- `Settings.requiredDifficulties` + a "Required difficulties" chip section on `SettingsPage` with
  explanatory copy. **Semantics** (per user): required difficulties must be charted **on every
  required instrument** (`satisfiesRequired`); with no required instrument it's a no-op (UI warns).

## Intensity per instrument (raised during difficulty work; follows it)

- [ ] **Show per-instrument intensity (the `diff_*` 0–6 rating) somewhere on the song card.** Idea:
      clicking/pressing the card's instruments row opens a **popover** (same pattern as the chart
      problems popover) listing each instrument with its intensity. `ChartInstrument.rating` already
      holds this 0–6 value (null = "?"), but the narrow `songCardChartSchema` only carries
      `instruments: [{ instrument }]` — so this needs the endpoint/DTO to also carry `rating` per
      instrument (extend `loadSongCardData` + `songCardChartSchema`). Distinct from difficulty TIERS
      (E/M/H/X presence) — intensity is the per-instrument hardness number. UI + endpoint update.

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
