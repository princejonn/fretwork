# Fretwork — TODO

Outstanding work + open threads. **Context may be cleared between tasks at any time** — so anything
unfinished, and every aside raised mid-task, gets a line here the moment it comes up, and survives the
clear. `CLAUDE.md` = durable project facts; **this file = what's still pending**. `.tmp/docs/worklog.md`
is the chronological _done_ + decisions history (read it after a compact to catch up).

Discipline: add a line as soon as a thread is raised; tick/delete it when done (move milestones to the
worklog). Keep it current — same reflex as committing.

## In-flight features

- **Opinionated browse: settings → browse/search** (big multi-phase feature on branch
  `spike/chart-preview`). Rule: **search stays pure** (settings never filter it — only pre-seed some
  facets on load); **browse gets opinionated** (required instruments/authors filter what's shown).
  Design locked with the PO: within instruments = AND, required authors = **ANY**, across the two =
  AND; **same-chart** qualifying (ONE chart covers every required instrument AND its primary author ∈
  required set); **accurate filtered counts** + **filtered sort** on dimension lists.
  - ✅ **Phase 1** — `AuthorPref.required` (ANY) = top signal in `chartScore` (platform) + settings
    author "required" toggle + help text. (commit `a5f9f91`)
  - ✅ **Phase 2a — songs lists** — genre/album/author songs filter to the same-chart predicate
    (`buildRequiredSongFilter`); cached findPaginated fast-path when no requirement. (commit `0cb75b2`)
  - ✅ **Caching** — `useCache("1d","public")` on ALL browse/read routes (prod-only, no-op in dev), so
    the complex required-filter queries (which bypass proteus's repo cache) serve from the response
    cache. (commit `9ee1fbe`)
  - ✅ **Phase 2b — dimension lists + accurate counts** — DONE. genres/artists/albums + the
    genre-artists / genre-albums / artist-genres cross lists filter to the qualifying set with accurate
    recomputed counts + filtered sort via `runRequiredDimensionQuery` (raw JOIN+GROUP through
    `source.client()` — proteus qb can't do a computed-count ORDER BY / raw JOIN). Two queries run
    SEQUENTIALLY + `client.release()` (single PoolClient — concurrent `Promise.all` deadlocks). Cross
    lists pass a song-level `scope` (`s.genre_id` / `s.artist_id`); albums pass a dimension `scope`
    (`d.artist_id`) for `/artists/:id/albums`. Verified on the real DB: genres 76ms, artists 143ms,
    genre-artists (scoped) 28ms. Unit tests in `required-filter.test.ts`.
  - ✅ **Denormalisation (the fast path)** — `Chart.instrumentKeys` / `difficultyKeys` / `issueCodes`
    `text[]` (GIN) + `Chart.primaryAuthorId` (indexed), rebuilt at ingest by `refresh-chart-facets.ts`
    (hooked into workers.ts `loaded>0` + run-load + run-refresh). Browse predicate is now one indexed
    row test (`c.instrument_keys @> $req AND c.primary_author_id = ANY($auth)`); search's
    instruments/difficulties/issues filters use the same GIN arrays (`@>` all / `&&` any). Backfilled
    on the 93k-chart dev DB. **⚠️ proteus `synchronize` HANGS adding columns on a large DB** (>10min,
    no progress) — had to add the columns via manual `ALTER TABLE … ADD COLUMN` + `CREATE INDEX … USING
gin` (13s total). Flag to the lindorm maintainer; see findings log.
  - ✅ **Phase 3 — client wiring** — DONE. `useRequiredParams()` derives `{requiredInstruments,
requiredAuthors}` from settings; the browse pages (genres/artists/albums + genre/artist/album
    detail sub-lists) pass them through the api-client hooks (`browseQuery`/`requiredQuery` →
    snake_case CSV query params, verified on the wire). Search pre-seeds the instrument + difficulty
    facets from the required settings **only on a fresh visit** (URL has no params) via
    `useSearchPreseed()` + a one-shot effect in `useSearchControls`; a shared/deep-linked URL is
    respected and search stays pure. Pre-seed source = required instruments + `requiredDifficulties`
    (the single "required" signal; nothing required → search opens clean).
- ✅ **PROTECT ENRICHMENT FROM INGEST OVERWRITE** — DONE. Audited `workers/enrich/*`: the only enriched
  field the chart-load upsert could clobber is `Song.artUrl` (album cover propagated onto every
  song); marked `@ReadOnly("upsert")` so a re-load fills new songs on INSERT but never overwrites the
  enriched cover on conflict. `Album.artUrl` + `Artist.artistImageUrl` are already safe
  (`findOneOrSave`, never re-written); `SongLink` is its own entity (untouched by the chart upsert).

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

## ✅ DONE — Fortnite Festival split into two standalone workers

Decoupled from the enchor ingest (`loaded > 0` gate) into `festival/festival-workers.ts`, gated by
`config.festival.{catalog,daily}.{enabled,interval}` (env `FESTIVAL__CATALOG__*` / `FESTIVAL__DAILY__*`;
ON in production.yml, OFF in dev/test). Feed URLs still in `ingest-config.ts`.

- **catalog** (`fortnite-festival`, ~6h): append-only — matches the full Festival catalog, inserts
  new matches, never deletes (community charts appearing for old songs get picked up over time).
- **daily** (`fortnite-festival-daily`, ~1h): diff-then-rebuild — `membershipsDiffer` compares the
  matched rotation set to what's stored; rebuilds only on a real change (add or remove), zero writes
  otherwise. Memberships ARE the state (no stored "last rotation" date).
- `buildSetlists` clean-slate now scoped to `category_id <> festival`, so the ingest worker never
  wipes festival. Verified live: festival survives buildSetlists (250 + 26), catalog `added:0`, daily
  `changed:false` on the unchanged capture. **Needs `WORKER__ENABLED=true` + the two `FESTIVAL__*`
  enables to actually run.**

## Enrichment: Odesli keyless is unusable for bulk (finding, 2026-07-08)

- Ran overnight; **Odesli 429'd continuously** even paced (8/min), tripping the 15min→6hr backoff
  and enriching ~nothing. Keyless ceiling behaves like a volume cap, not a simple rate — slower
  pacing won't rescue it. `SPACING.odesli` reverted to 10s + commented. **Real fix = an API key**
  (`ENRICHMENT__ODESLI__API_KEY`, free from developers@song.link). Left disabled keyless. Deezer +
  Apple at 80% pacing ran fine overnight.

## Direct provider clients to replace Odesli's role (Odesli kept, disabled)

Decisions made 2026-07-08 (grounded in live API checks):

- ✅ **Napster DROPPED** — the service shut down (~Jan 2026, pivoted to AI); a Napster link is dead.
  Removed from `DISPLAY_PROVIDERS` + `ODESLI_PROVIDERS`; 72 dead `napster` `SongLink` rows deleted.
- ❌ **SoundCloud skipped** — its API needs a paid/Artist-Pro-gated app registration. Stays an
  Odesli-sourced (link-only) provider for now.
- ⏸ **Tidal direct client — PAUSED (blocked externally).** Our app can't self-enable the
  client-credentials grant; TIDAL has to grant that permission. Parked at the bottom of this file
  until they do. So `tidal` stays an Odesli-sourced provider for now.
- **Odesli KEPT** (disabled): now `tidal`/`spotify`/`youtube`/`soundcloud`; re-enable when its rate
  limit calms (a month or two) — it's the widest long-tail net.

## ✅ DONE — React types & context conventions (user feedback)

All children-taking components now use `FC<PropsWithChildren>` (Api/Query/Player-container/Combine
providers, `ApiClientProvider`, `Shell`, `AppTheme`, `AppShell`/`BrowseRow`/`SongGrid`,
`PlayerProvider`). `ReactNode` kept only for real value props (action/sidebarFooter/icon).
`PlayerProvider` already followed the tripadmin state pattern; `ApiClientProvider` is a pure DI
context (null default + throwing hook). Convention documented in CLAUDE.md ("React types & context
conventions").

## ✅ DONE — Tidy web/src structure (hooks folder + share into packages)

- Global client utils lifted to **`packages/core`** (Electron-reusable): `sort`, `letter`,
  `group-sections` (core gained a `@fretwork/contract` dep for `sort`; resolves via workspace symlink,
  no lock change — like the `@lindorm` file: manifests).
- Web **hooks → `apps/web/src/hooks/`**: `use-settings`, `use-song-card-chart`, `useBrowseControls`,
  `useSearchControls`, `nav`. Web **utils → `apps/web/src/utils/`**: `search-url`, `chart-rows`
  (+ test). `web/src` top-level is now just `App`/`config`/`main`/`vite-env`.
- **Still web-local (ui-coupled, lift when desktop lands):** `chart-rows` + `use-song-card-chart`
  produce `@fretwork/ui` view-model types, so they can't sit in `core`/`platform` (no ui dep). When
  desktop arrives, extract to a shared ui-consuming package. The pure pick logic already lives in
  `platform`.

## ✅ DONE — Proxy test structure (co-location + **fixtures**)

- `src/test/browse-routes.test.ts` (one monolith over ~7 routes) **split into co-located per-route
  files** next to each route: `routes/v1/{genres,artists,albums}/index.test.ts`,
  `routes/v1/{albums/[albumId],artists/[artistId],genres/[genreId]}/index.test.ts`,
  `routes/v1/artists/[artistId]/albums.test.ts`. Same 13 cases, now 7 files. `src/test/` removed.
- `createTestPylon` → **`src/__fixtures__/create-test-pylon.ts`** (routes path unchanged — same depth
  under `src`). Convention added to CLAUDE.md.
- [ ] **FLAG (not done — needs your call):** the in-memory `paginate` helper in `createTestPylon`
      reimplements proteus pagination. You (lindorm maintainer) suggested `@lindorm/proteus` should
      provide a paginating mock `findPaginated` so the harness doesn't hand-roll it. Per the @lindorm
      STOP/flag rule I've NOT touched proteus — decide upstream, then the fixture drops its `paginate`.

## ✅ DONE — Route folder structure: `[param].ts` → `[param]/index.ts`

Collapsed all 4 (`albums`/`authors`/`genres`/`setlists`); `artists`/`songs` were already correct.
Route-scan test confirms mounts unchanged (`[param]/index.ts` = `/v1/…/:param`).

## ✅ DONE — Feature utils → `features/<feature>/utils/`

_(kept below for the audit-other-features note.)_

- [x] Cross-handler utils sit loose at the top of a feature folder — moved them under
      `features/<feature>/utils/`. `features/browse/` is the offender: `build-order`, `escape-like`,
      `name-filter`, `setlist-cover-tiles`, `setlist-series`, `song-card-data` (+ their tests) →
      `features/browse/utils/`. Audit every feature; `search`/`stats` already group by kind
      (handlers/queries/schemas). Update CLAUDE.md's feature-folder convention to name `utils/`.

## ✅ DONE — Handlers use `ctx.proteus.<method>` directly

Dropped `const proteus = ctx.proteus` in all 24 handlers → `ctx.proteus.…` inline (TS narrows
`ctx.proteus` non-null across the awaits after the `if (!ctx.proteus) throw` guard — verified). Swept
the whole tree: proteus was the only aliased capability (no `ctx.logger`/`aegis`/`amphora` aliases).
Rule added to CLAUDE.md.

## Search page restructure (raised mid-commit-sweep; UI polish)

- [x] **`SearchPage` layout + search architecture — DONE (2026-07-09, uncommitted).** Shared
      `SearchLayout` shell; search reworked into `POST /v1/search/{songs,artists,albums,genres,setlists}`
      (one endpoint + `useSearch*` hook per entity, all POST bodies, pure); global search bar
      (`GlobalSearchContainer` in `AppShell.search` — desktop top bar + mobile expand) is the one query
      input, writes `?q`; multi-entity Search page fans out to the 5 hooks (bare query) / songs-only
      when filtered; browse simplified to prefix + sort (opinionated required filter kept). See CLAUDE.md
      "Search & relevance" + the 2026-07-09 worklog. **Follow-ups:** (a) the setlist search route needs a
      **proxy restart** (tsx-watch misses new route files); (b) **live browser verification** of the
      global-bar URL sync / mobile expand / multi-entity render; (c) **remove the now-dead `hasQuery`
      text-search branch** from the browse handlers (artists/genres/albums) + their `search` schema param
      (no client sends `?search` to browse anymore).
- [ ] **Collapse the advanced-search knobs by default.** Now that the multi-entity relevance search is
      strong, the advanced filter card on `/search` no longer needs to be open on arrival — make it a
      collapsible card/bar (expand/collapse toggle), **collapsed on first search**. The bare query gives
      the songs+artists+albums+genres+setlists sections; expanding the knobs is the opt-in for a
      filtered songs-only search. (The card is the `filters` slot passed to `SearchLayout` in
      `SearchPage`; wrap it in a Collapse + a header toggle. Consider defaulting expanded only when the
      URL already carries facets — a deep-linked filtered search should open expanded.) Raised 2026-07-09.
- [ ] **Per-section pagination in multi-entity search (arrow buttons, local state).** Each search
      section (songs/artists/albums/genres/setlists) caps at 20 (page 1). When an entity has >20
      matches, let the user page WITHIN that section — prev/next arrow buttons on/beside the section
      header — kept in **local component state, NOT the URL query string** (the URL stays clean). The
      `/v1/search/*` endpoints already take `page` in the POST body + return `totalPages`/`hasMore`, so
      it's: bump that section's local page → refetch just that hook. Raised 2026-07-09.
- [ ] **Search history.** Save each executed search's filter state to localStorage (device-local v1),
      keeping the most recent ~50 (dedup identical searches). Offer the history on the search page —
      selecting an entry re-populates the filters + re-runs. Phase 2: move the history onto the `User`
      (last ~50 searches) so it syncs across devices, same as the other per-user settings.
- [ ] **Issues filter → simplify to "No <group>" exclusions (by severity/group, not per-code).** The
      current issues dropdown lists specific codes — nobody wants to FIND charts with a specific error;
      they want charts WITHOUT problems. Replace with coarse **exclude** options by group/severity:
      "No errors" / "No warnings" / "No info" (exclude charts that have any problem at that level).
      Simpler + matches intent. (Server already has `hasIssues` coarse + `issueCount`; may need
      severity-scoped exclusion — a chart has `issueCount` but severity lives per-code in `ChartIssue`,
      so excluding "has any warning" needs a severity-aware predicate. Scope when picked up.)

- [ ] **`pick-best-chart`: consider a weighted-sum instead of the lexicographic tie-break tuple.** The
      pick compares a fixed-priority score tuple where each criterion is a strict tiebreak for the
      previous — so a criterion never influences the result unless everything above it ties. Some of
      the middle criteria (preferred difficulty, wanted-instrument coverage, official, credited-official
      author) are arguably **peers** — "equally important" — where a weighted sum gives a more honest
      trade-off (e.g. covering 2 wanted instruments could outweigh a marginally-lower-priority author)
      instead of the rigid order. Likely shape: keep the STRONG signals strict/dominant (required
      author, then primary-author priority — the PO explicitly wants a required author to ALWAYS win),
      then a **weighted sub-score over the peer preferences**, then the cleanliness tiebreakers.
      Watch-outs: (a) term **scaling** — `authorScore` can be ~20, `instruments.length` ~5, so raw
      weights get dominated by magnitude, not intent → normalise each term to a common range first;
      (b) weights are fuzzier + less predictable to tune than a priority list. First decide WHICH
      criteria are truly peers vs strict-priority (a product call) before implementing.

## ✅ DONE — Full i18n sweep (2026-07-08)

Swept all hardcoded frontend copy into `@fretwork/i18n` (commit `44ad0df`): 21 new keys × 12 locales
(nav/song/settings/a11y), inline English `defaultValue` fallbacks dropped, 4 hardcoded aria-labels
(open-nav, clear-filter, breadcrumb, drag-reorder) moved to `a11y.*`. Scans confirm zero remaining
hardcoded aria-label/placeholder/title/text-prop/JSX-text literals (only brand `"Apple Music"` +
3 dynamic-key fallbacks stay). **Architecture change:** the fallback locale (`en-GB`) is now BUNDLED
in-memory (`partialBundledLanguages` + `resources`) so the source language is always synchronous — no
raw-key flash before http-backend loads, and `t()` works with no server in tests. That's what lets
components use bare `t("key")` (no `defaultValue`). Other 11 locales still http-backend-loaded. All
12 in sync at 180 keys. Non-English translations of the 21 new keys are best-effort (machine-quality,
help sentences flagged) — a native-speaker review pass is the only follow-up.

## Known gaps / optional

- [ ] **Live browser verification** — restart the proxy dev server (rebuilt contract + new
      `/songs/:id/preview` endpoint + narrow-chart list DTOs + cache/rate-limit change), then eyeball the
      client end-to-end (player, cards, 1/2/3 grid, MiniPlayer, detail).
- [x] **/songs/:id completeness** — DONE (commit `5398a17`). `setlists` now filled from SetlistSong
      (id + role, detail-only; search stays `[]`). `versions` dropped from the contract — enchor
      exposes no re-upload history and ingest overwrites a chart in place, so it could only ever be
      `[]`; `chartHash` documented as the content-version marker for the future "update available"
      check (client stores it at download, compares to current).
- [x] **Search array leanness** — DONE (commit `c1fff20`). Search results now carry the narrow
      `songCardChartSchema` (like browse); the fat `SongChart` + full download surface stay on
      `GET /v1/songs/:id` (its own `songDetailSchema`). `projectSongs` gained a `"search" | "detail"`
      mode. Verified on the loaded DB (search chart = `{instruments,authors,official,issues}` only).
- [ ] **Dead search integration test** — `search-songs.integration.test.ts` (opt-in `DB_TESTS=1`) is
      pre-existing broken: its `search()` helper feeds `searchSongs` a RAW request, so `req.sort` is
      undefined → crash on the first assertion, and its `sort: {field,dir}` inputs aren't even
      schema-valid (the schema wants a string or `{field,dir}[]`). Fix = parse each request through
      `searchRequestSchema` + correct the `over` shapes. Left untouched (out of scope for the leanness
      change; my feature was verified via a throwaway real-DB script instead).
- [x] **Responsive / mobile-ready audit** — DONE. Swept every component + page; all mobile-ready.
      Principle (per the PO): components **reflow to multiple rows when space requires** (fluid
      `flexWrap`, not viewport breakpoints where a wrap suffices). Findings: - **ChartTable** (the wide-table offender): below `sm` → a stacked card per chart (icons wrap,
      fields stack, difficulty + problems on a footer row, pinned accent kept); at `sm`+ → the table
      in a `TableContainer` so a wide row scrolls the table, not the page. The chart card itself
      reflows. Covered by unit tests (forced media query). - **SongCard**: the instrument-icons + difficulty row was `nowrap` + `overflow:hidden` (clipped);
      now `flexWrap:wrap` so it spills to a second line when the card is narrow. Dropped the old
      "never wraps so all cards are equal height" rule (the PO wants multi-row over clipping; grid
      rows just grow to fit). - Already fine: grid (`SONG_CARD_COLUMNS` xs:1/md:2/lg:3), `DetailHeader` (stacks `xs:column`),
      `ListenSection`/`SortButtons`/`PaginationBar`/search filters (`flexWrap`), `LetterBar`
      (rail↔dropdown), `MiniPlayer` (`width:{xs:calc(100vw-32px)}`), `EmbedPlayer` (`width:100%`),
      `minWidth:0` flex hygiene throughout. - Check breakpoints via Storybook's viewport toolbar (no per-viewport stories).

## Tests → in-memory drivers (once proteus is trusted)

- [ ] **Switch the test suite off Postgres/Redis onto the `@lindorm` in-memory drivers.** Once we have
      more confidence in proteus, tests won't need composed pg/redis — so `docker:up` stops being a
      test prerequisite. Heads-up from the PO (2026-07-08); do it when proteus confidence is there.

(Longer-horizon backlog — multi-country enrichment, "play this next", users/OIDC IdP — lives in CLAUDE.md.)

## Soundtracks — curated admin collections (future; needs auth)

- [ ] **A "soundtrack" = an admin-curated, ordered collection of catalog songs** (e.g. "Guardians of
      the Galaxy: Awesome Mix Vol. 1"). Create a soundtrack, add songs to it; browse soundtracks +
      see their songs, so a user can go "I loved this soundtrack — let me grab those charts."
      **Admin-only authoring → gated on user login (Phase 2 OIDC IdP)**, so this rides that. But the
      READ side (browse soundtracks + their songs) should be public + wired into the UI now-ish. - Shape: very close to the existing **Setlist** concept (a named collection of songs with cover
      art + membership), but _hand-curated by an admin_ rather than derived from enchor packs — so it
      likely reuses `Setlist`/`SetlistSong` (a new category/role for "soundtrack") + the setlist
      browse/detail UI, OR a parallel entity if the curation model diverges. Decide when picked up. - Needs: authoring endpoints (create/rename/reorder/add-remove songs) behind admin auth; the
      song-picker can reuse the **/suggest** typeahead; public browse/detail like setlists.

---

## ⏸ PAUSED — Tidal direct client (waiting on TIDAL to grant client-credentials)

Blocked externally; revisit if/when TIDAL enables the grant for our app. Live-tested `POST
https://auth.tidal.com/v1/oauth2/token` (HTTP Basic `client_id:secret`, `grant_type=client_credentials`)
with the creds in `.env` (`ENRICHMENT__TIDAL__CLIENT_ID/CLIENT_SECRET`): the client is recognised but
the response is `unauthorized_client` — _"Grant type client_credentials is not allowed for this client"_
(sub_status 1002). We **cannot self-enable** the grant (scopes don't help — different axis); TIDAL must
grant catalog/client-credentials permission on the app.

**When unblocked, build in one pass** (mirrors the Deezer/Apple client pattern):

1. `createTidalClient({ rawDir, offline, logger, clientId, clientSecret })` — client-credentials token
   fetch + cache/refresh (respect `expires_in`), file-capture middleware, `fromCache()`.
2. First verify the **live search response shape** with a real token, then implement search-by-artist+name
   against `openapi.tidal.com/v2` (`searchResults` / JSON:API) → track id + share URL.
3. `enrichment.tidal.{ enabled, interval, batchSize, clientId, clientSecret }` config (OFF by default,
   ON in production.yml once creds exist) + a gated worker in `buildEnrichWorkers`, `SPACING.tidal`.
4. Tidal embed in `utils/embed-url.ts` (`embed.tidal.com`); write `SongLink(provider="tidal", country="US")`.
5. Remove `tidal` from `ODESLI_PROVIDERS` (avoid dupes) once the direct client is live.
