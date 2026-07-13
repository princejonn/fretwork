# Fretwork proxy — Claude working context

**Read this first.** It's the durable project context that survives compaction; keep it
current — whenever a decision, convention, or gotcha lands, add it here (same discipline as
committing). Personal/cross-conversation notes live in Claude memory; project facts that
belong with the code live here.

**Context is cleared between tasks.** The PO expects to be able to `/clear` at any point, so nothing
may live only in the conversation. When a task spawns side-threads or follow-ups, capture each in
`TODO.md` (next to this file) the moment it's raised. Split of responsibility: **`CLAUDE.md`** = durable
project facts/conventions · **`TODO.md`** = what's still pending (the outstanding-work tracker) ·
**`.tmp/docs/worklog.md`** = chronological _done_ + decisions history. Read `TODO.md` + the worklog
first after a clear to pick back up.

## What this is

A caching proxy over `api.enchor.us` for Clone Hero chart search/download — the backend for a
(separate) React+Electron client. Git root is this repo: `apps/proxy` (the service) +
`packages/core`, `packages/contract`. Built on the in-house `@lindorm/*` stack.

## Commands (run from `apps/proxy`; repo root uses `turbo run <script>` for all workspaces)

- Dev: `npm run dev` (tsx watch) · Typecheck: `npm run typecheck` · Lint: `npm run lint`
- Build: `npm run build` (rm dist → tsc → copy setlist JSON + mkdir empty scan dirs)
- Test: `npm run test` (vitest 4). Single file: `npx vitest run <file>` · by name: `-t "<pattern>"`
- Ingest one-shot: `npm run scan:ingest` · Local pg/redis: `npm run docker:up` / `docker:down`
- Container: `docker build -t fretwork-proxy .` from repo root; compose `proxy` is behind `--profile app`

## Stack & conventions

- TypeScript ESM, zod 4, Node ≥24, vitest. ORM: `@lindorm/proteus`; HTTP framework:
  `@lindorm/pylon` (Koa). `@lindorm/*` are registry-installed at `^` (not `file:` links).
- Prefer `@lindorm/is` over `typeof`, `@lindorm/utils` over hand-rolling; one util per file.
- Don't alias `ctx`'s injected capabilities to locals — use `ctx.db.…` (the proteus session, set as
  `db: proteusSource` in `pylon.ts`) / `ctx.logger.…` inline (no `const db = ctx.db`). Keep the
  `if (!ctx.db) throw` guard — TS narrows `ctx.db` non-null across the awaits. Destructuring the request
  payload/state IS fine: `const { a, b } = ctx.data` / `const { e } = ctx.state`. (v1 is public: `aegis`/
  `amphora`/session capabilities are off — no handler uses them.)
- Tests: use the `@lindorm/<pkg>/mocks/vitest` factories (`createMockLogger`, `createMockProteusSession`,
  …) — every `@lindorm` package ships mocks; don't hand-roll them.
- Test placement: **co-locate `*.test.ts` next to the code** — a route's full-stack test lives beside
  it (`routes/v1/albums/index.test.ts`), a util's beside the util. No central `test/` dir. Shared test
  harnesses/fixtures (e.g. `createTestPylon`) go in `src/__fixtures__/`.
- Contract schemas are camelCase; snake_case wire is handled by pylon/conduit middleware.
- Route features under `src/features/*` (group by kind: `handlers/`, `queries/`, `schemas/`,
  `utils/`). A feature's own utils live in `features/<feature>/utils/` — never loose in the feature
  root. Workers under `src/workers/*`; cross-feature utils in `src/utils/*`.
- Verify `@lindorm` APIs from the local monorepo source, not READMEs.
- **Work on `main`. NEVER create a new branch (or switch to a non-`main` branch) unless the PO
  explicitly says so.** Commit directly to `main`. If you ever find yourself on another branch,
  flag it and fast-forward `main` back onto it — don't keep working off `main`. (This overrides the
  generic "branch first" habit in the global `~/.claude/CLAUDE.md`.) General commit hygiene — no
  attribution, commit only when asked — still lives in the global file.

## `@lindorm/*` issues — STOP, report, flag, await

If any `@lindorm/*` package misbehaves (bug, crash, surprising behavior): **stop — do not
quietly work around it and continue.** Then: (1) log it to the lindorm monorepo TODO —
**`/Users/jonn/Projects/lindorm/TODO-MONOREPO.md`** (the canonical tracker for `@lindorm/*` work,
outside this repo; add an unchecked `- [ ]` bullet under "Other open monorepo items"), (2) flag it
to the user, (3) await an upstream fix — the user maintains the lindorm monorepo and fixes these at
the source. Only apply a workaround if the user explicitly says to. (The workarounds in "Gotchas"
below predate this rule and are already committed.) The old fretwork-local log
`.tmp/docs/lindorm-ecosystem-findings.md` is now HISTORY ONLY — its unresolved items were migrated
to `TODO-MONOREPO.md` (2026-07-11); don't add new findings there.

## Boundaries (project-specific — general git/secrets/deps rules are in global `~/.claude/CLAUDE.md`)

- ⚠️ **Migrations are protected:** never edit `src/proteus/postgres/migrations` or change the DB schema
  without explicit sign-off. (Candidate for a write-blocking hook.)
- 🚫 Never work around an `@lindorm` bug — follow the STOP rule above.

## Architecture — v1 is PUBLIC

- No users/auth/sessions/subscriptions. pylon session + kryptos are OFF; amphora is KEK-less.
  `/health` and `/v1/*` are public, no cookies are set.
- That model was built then removed (2026-07-02) and deferred to a dedicated OIDC IdP, where
  the proxy becomes a resource server. As-built design: `.tmp/docs/users-and-auth-asbuilt-DEFERRED.md`.

## Client (BUILT — web + desktop; downloads/locales = later phases, see TODO)

- React + Electron client, in this monorepo — `apps/web`, `apps/desktop`, the shared renderer
  `packages/app` (`FretworkApp`), + `packages/ui` + `api-client` + `platform`. Apple Music/Spotify
  feel: standard left sidebar, browse-first + image-rich (album art), NOT Bridge-like. Electron phases
  0–5 done (shared renderer, native settings, local-library "installed" matching); Phases 6 (download) /
  7 (locales) / 8 remain — see `TODO.md`.
- Stack: Vite, React Router + use-query-params, TanStack Query, MUI + Emotion, `@lindorm/conduit`
  - `@lindorm/errors`, Storybook. `ui`/`api-client` stay platform-agnostic; platform capabilities
    are injected via `packages/platform` (presence = feature gate; e.g. `libraryScanner`/`fileSystem`
    are desktop-only).
- v1 is public: browse/search/download + (desktop) local library scan/management — **no auth
  needed**. Phase 2 (OIDC IdP) _enhances_ with login + subscriptions + cross-device sync; it does
  NOT gate the local features. Full plan: `.tmp/docs/client-plan.md`.
- **Installed-library matching (desktop).** A chart's rename-proof **content fingerprint**
  (`@fretwork/core` `chartFingerprint`: sorted per-tier `noteCount:maxNps` + audio length + instrument
  set, a normalised STRING not a hash) is stored indexed on `Chart.contentKey` (computed in JS at load
  time — SQL can't match the float rounding) and rides the chart DTOs. The desktop scanner
  (`scan-chart`) builds the SAME key from local files, so `LibraryProvider`/`useInstalledLibrary`
  (`@fretwork/app`) flags a chart "installed" by set membership — surviving Bridge's song.ini renames
  (md5 only catches byte-identical, ~1%). The residual (content differs from enchor's copy) resolves
  server-side via **`POST /v1/library/resolve`** (manifest → exact `content_key` match + trigram
  song-name fallback → `{ownedSongIds, ownedChartIds}`). NB scan-chart's `instruments`/`noteCounts`
  cover only the 10 fret instruments (vocals/lyrics are separate booleans), so adding video/art/lyrics
  to a folder does NOT change `contentKey` — only md5. We never modify charts on ingest (metadata-only
  proxy; "renaming magic" is `Song`-identity rollup, `Chart.*` stays verbatim). ⚠️ The `chartFingerprint`
  helper lives in `@fretwork/core/src/content-key.ts` — deliberately NOT `fingerprint.ts`: privacy
  ad-blockers (uBlock/Brave/AdGuard) blocklist any served URL containing the token `fingerprint`, so a
  `dist/fingerprint.js` gets `ERR_BLOCKED_BY_CLIENT` in Vite dev (per-module serving) and core fails to
  load. Keep the file/URL free of that word (symbol names are fine — only the path is matched).

## Client component architecture (presentational / container / page)

- **Co-locate stories + tests.** A component's `*.stories.tsx` and `*.test.tsx` live in the SAME dir
  as the component — never a separate `__tests__`/`stories` folder (the `.storybook/` config dir aside).
- **Story titles group under a category header** (`title: "<Category>/<Component>"`), never a flat
  `Components/*`. Current headers: **Actions** (buttons), **Media** (players/listen), **Cards**,
  **Chart** (chart/instrument detail), **Layout** (shell/header/grid/nav), **Inputs** (filters), **Settings**.
  Put a new component under the fitting header; add a header only when a group of components needs one.
- **No per-viewport stories.** Stories vary by _props/state_ (loading/empty/error/variant), not by
  screen size — check responsiveness by flipping any story with Storybook's built-in viewport toolbar.
  Responsive behaviour that has logic (e.g. a `useMediaQuery` layout switch) gets a unit test that
  forces the media query, not a `Mobile` story.
- **Dumb (presentational) → `packages/ui`.** Props in, callbacks out. Internal _UI_ state is fine
  (drawer open, hover, a controlled input). **No `api-client` hooks, no `platform`, no IO/fetch.**
  `useTranslation` (i18n) IS allowed — it's presentational, not IO. Components default their own
  chrome text to `t("…")` (overridable by props); the app inits `@fretwork/i18n` once.
  Loading/empty/error are **props/variants** (so every visual state has a Storybook story). Each gets
  a Storybook story + RTL test. `MediaCard`, `AppShell`, `BrowseRow` follow this.
- **Container (connected) → per-app `apps/web/src/containers/` for now.** The only place `api-client`
  hooks + injected `platform` run: fetch/mutate → **bind DTO fields to a dumb component's props** →
  render it. Named with the **`Container` suffix**. Kept app-agnostic (routing/platform injected) so
  it lifts into a shared package when desktop lands. Tested with msw; no Storybook.
  - Binding a contract DTO to props (`genre.name → title`, `artUrl → imageUrl`) is presentational,
    **not** the forbidden client-side "massaging" (cross-call joins, recomputing fields, casing
    hacks). Containers bind; they don't transform. See the dumb-client rule (proxy owns all shaping).
  - **The ONE sanctioned client-side computation: the chart pick** (`packages/platform/pick-best-chart.ts`,
    `pickBestChart`/`chartScore`). Which chart of a song we'd auto-download / pin, given the user's
    settings. It **stays client-only, permanently** — it's a pure function of per-user settings whose
    combination space is far too large to cache server-side, and settings live only on the client. It
    does NOT move to the API. This is the deliberate exception to "proxy owns all shaping" (the shaping
    here is per-user, not global). Model (implemented): REQUIRED instruments+authors+tiers are a **hard
    filter** (candidacy — `satisfiesRequired`; no candidate ⇒ null); PREFERRED instruments/authors/
    difficulty are a **weighted sub-score** (each normalised 0..1 × the `WEIGHTS` constant — coverage 3
    heavy, author-rank 2, difficulty 1.5, official-credited 1, official 0.5, instrument-count 0.25);
    cleanliness (errors→warnings→info) is a strict bottom tiebreak, kept OUT of the weighted sum so huge
    issue counts can't dominate. Browse can opt out of the required filter via the global
    **`showAllInBrowse`** setting (a Switch in Settings → "Browsing"); when on, `useRequiredParams`
    returns empty so ALL browse lists show everything — song detail still filters charts (the pick reads
    settings directly, not `useRequiredParams`).
  - **Difficulty is PER-INSTRUMENT, not global.** `InstrumentPref` carries its own ordered
    `difficulties: DifficultyPref[]` (`{key, required}`) — a chart's guitar and drums chart different
    tiers, so difficulty lives under the instrument. Settings UI = the nested `InstrumentPreferences`
    (`packages/ui`, expand a row for its tiers). REQUIRED tier = hard filter (AND, only bites on a
    required instrument); the "either tier is fine" case is the ordered preference list. Browse honours
    it too: the client sends `<instrument>:<tier>` **pairs** (`useRequiredParams`) and the proxy tests
    them against the denormalized **`Chart.instrumentDifficultyKeys`** GIN array (`guitar:expert`) — a
    same-chart per-instrument test the chart-level `difficultyKeys` can't express. Backfilled by
    `refresh-chart-facets`.
- **Pages → `apps/web/src/routes/`.** Compose components + layout. **A page MAY call hooks / act as a
  container itself** — as long as that wiring lives in exactly one place. The moment the same wiring
  is needed elsewhere, extract it into a `*Container`. (So a one-off page fetching directly is fine;
  duplicated fetch/bind logic is a container.)
- **Pagination is page-based, NOT infinite.** Infinite scroll accumulates every loaded card in the
  DOM → lag on the image-heavy 19k-artist lists. So: numeric `PaginationBar` (only the current page's
  tiles are ever mounted). `page`/`pageSize` are URL-backed (`?page`/`?size`), shareable, reset to
  page 1 on any query/sort/facet change; `keepPreviousData` holds the page while the next loads. The
  **client owns pageSize** (25-step options to the server's 250 cap, default 100) — `useBrowseControls`
  / `useSearchControls` are the URL-state hooks. The A–Z bar is a **prefix filter** (its own `?prefix`
  param → `name ILIKE 'x%'`), mutually exclusive with text search (`?q`), reusing the numeric pagination
  over the subset — NOT a letter→page jump. See "Search & relevance" for the full name-input model.

## React types & context conventions

- **Components that take children use `FC<PropsWithChildren>`** — never hand-type
  `({ children }: { children: ReactNode })`. With extra props: `FC<PropsWithChildren<{ … }>>`, or an
  `interface Props extends PropsWithChildren { … }` + `FC<Props>`. `ReactNode` stays only for real
  ReactNode _value_ props (e.g. `action`, `sidebarFooter`, `icon`), not for `children`.
- **Stateful contexts follow the tripadmin pattern** (`../_osprey/tripadmin-react` `AuthContextProvider`
  is the reference; `ui/PlayerProvider` is ours): split `ContextState` + `ContextFunctions` →
  `ContextValue`; an `initialState`; `createContext<ContextValue>({ ...initialState, fn: () =>
Promise.reject("Context has not been initialised") })` with rejecting/throwing default stubs; one
  `useState<ContextState>`; `useMemo` the value; a `useX()` = `useContext` hook. A **pure
  dependency-injection context** (inject a client, no state — e.g. `api-client`'s `ApiClientProvider`)
  skips the state machinery: `createContext<T | null>(null)` + a hook that throws when null.

## i18n (`@fretwork/i18n`)

- **All user-facing copy lives in the locale files — use bare `t("key")`, no inline `defaultValue`.**
  The one exception is a genuinely dynamic key whose value isn't known at author time
  (`t(\`issue.${code}\`, { defaultValue: code })`, theme mode, provider brand). Brand names (e.g.
  "Apple Music") aren't translated.
- **The fallback locale (`en-GB`) is BUNDLED in-memory** (`resources` + `partialBundledLanguages`),
  the other 11 load over **http-backend** from `/locales/<lng>/translation.json`. So the source
  language is always synchronous — no raw-key flash before the fetch, and `t()` resolves with no HTTP
  server (that's why RTL/Storybook render real copy). Add a key = add it to en-GB **and** all 11
  others (keep them in sync; there's no automatic English fallback into the fetched locales beyond
  i18next's `fallbackLng`).
- **12 locales**, plural keys use `_one`/`_other`, interpolation `{{count, number}}` / `{{list}}`.
  Non-English copy for the recent sweep is machine-quality — a native review pass is outstanding.

## Deploy

- Target: **Podman + Caddy** (reverse proxy, TLS) on a **Hetzner** box, DNS via **Gandi**.
  Caddy is the ONE trusted proxy hop; Gandi (DNS) and Hetzner (host) add none.
- Ports: production listens on **3000** (`config/production.yml`); dev shifted to **53000** to
  coexist with the lindorm-monorepo. compose maps host 53000 → container 3000.
- Image: root `Dockerfile`, multi-stage (npm ci → turbo build → prune → slim runtime), runs
  from `apps/proxy` so node-config finds `./config`. compose `proxy` service is behind
  `--profile app` (plain `up` just runs pg/redis for local `npm run dev`).
- Config: node-config (`config` pkg). Defaults baked (`default.yml` + `production.yml`); env
  vars are the primary override (each schema leaf → CONSTANT_CASE joined by `__`, e.g.
  `WORKER__ENABLED`, `POSTGRES__URL`); optional `config/local.yml` overlay bind-mount. Never
  mount the whole config dir — it shadows the baked defaults.
- Health = **LIVENESS only**: `callbacks.health = null` → `/health` is a pure 204 (no DB, no
  backfill). A DB blip must NOT restart the container (restarting can't fix Postgres). Dockerfile
  HEALTHCHECK pings every 1s through a 2-min start budget, then 60s interval / 5 retries. On
  Podman, use `--health-on-failure=restart` (or a Quadlet unit) to actually restart on unhealthy.
- Rate limit: **sliding** window, 300/1m per IP, skip `/health`. Keys per `ctx.request.ip`; pylon
  `proxy:true` trusts Caddy's `X-Forwarded-For`. Have Caddy overwrite XFF
  (`header_up X-Forwarded-For {remote_host}`) and publish the container to loopback only, so the
  key can't be spoofed.
- Logging/metrics: pylon/proteus already do request/response + DB logging. Only add
  `.info()/.debug()` in handlers for the WHY. pylon's audit log is for POST/PUT entity changes
  (future admin endpoints), NOT general/automation logging.

## Search & relevance

- **Relevance = "no explicit field sort" over a text query** — ranked by match quality, NOT
  popularity. Tiers: **exact → prefix → contains → fuzzy (trigram)**, then `similarity()` desc, then a
  popularity tiebreak (`chart_count`/`song_count`) + stable `id`. Shared helpers in
  `apps/proxy/src/utils/`: `text-match-where.ts` (the WHERE — substring OR trigram `%`, broadens to
  typos) + `relevance-order.ts` (the ORDER BY CASE). Both take table-qualified columns (queryBuilder
  aliases the root as `t0`); search ranks `[name, artist_credit]` (name tier beats artist), browse
  ranks `[name]`.
- **Fuzzy needs `pg_trgm`** — enabled automatically by a `@Index({ using: "gin", opclass:
"gin_trgm_ops" })` on the name columns (Song.name/artistCredit, Artist/Genre/Album.name); proteus
  emits `CREATE EXTENSION IF NOT EXISTS pg_trgm` when any index uses a `*_trgm_ops` opclass (no hand
  migration — synchronize does it). **Never edit migrations for this** (protected); it's index-driven.
- **Search is a first-class feature: `POST /v1/search/{songs,artists,albums,genres,setlists}`** (ALL
  POST — bodies, no query strings, so they can grow). Dimension bodies = `{ query, page, pageSize }`
  (contract `dimensionSearchRequestSchema`); songs takes the rich `SearchRequest` (filters/ranges/sort).
  Dimension handlers (`features/search/handlers/search-<entity>-handler.ts`) do relevance name-match
  (`queryBuilder` + `textMatchWhere` + `relevanceOrder`) and return the **browse DTOs**
  (`Paginated<BrowseArtist|Album|Genre|Setlist>`). **Pure** — NO settings/required filter (search never
  honours settings, and no settings pre-seed either: `/search` opens clean — browse is the opinionated
  surface, search is pure end-to-end). Setlist search needs `Setlist.name` trigram index
  - sets `series: null` (no section grouping). Hooks: `useSearchSongs/Artists/Albums/Genres/Setlists`.
- **Songs search** (`search-songs.ts`): relevance when `sort` empty AND `query` present → `whereRaw`
  fuzzy + `orderByRaw` relevance; empty sort + NO query = `chartCount DESC`; explicit field sort = plain
  substring + that order.
- **Browse = prefix + opinionated, NO free-text search.** Browse pages + `useBrowseControls` have only
  the `?prefix` A–Z letter bar + `?sort` + `?page` (search moved to `/v1/search/*`). The **required
  (settings) filter STAYS** — browse stays opinionated (only artists/etc. satisfying required
  instruments/authors show; `runRequiredDimensionQuery`). ⚠️ The browse handlers still carry a now-DEAD
  `hasQuery`/relevance branch (no client sends `?search` to browse anymore) — cleanup pending.
- **Client — one global search input.** `GlobalSearchContainer` (the ONLY query input) is injected into
  `AppShell`'s `search` slot: a sticky top bar on desktop, a search-icon-that-expands-a-field in the
  mobile top bar. It owns the debounce and writes `?q` — in place on `/search` (keeping facets, page→1),
  else navigates to `/search?q=`. `useSearchControls` READS `?q` (no local input/debounce). The Search
  page has no own hero (`SearchLayout`'s hero is optional — omit `onSearchChange`).
- **Multi-entity Search page.** A bare query fans out to the five `useSearch*` hooks → per-entity
  sections (songs/artists/albums/genres/setlists, ≤20 each) that render as each resolves; empty sections
  hide. The instant any advanced knob is turned (`useSearchControls.hasFilters`) it collapses to the
  filtered songs-only grid (+ sort + paging). `SortButtons` relevance is the empty-sort default;
  `?sort=relevance` pins it.

## Ingest worker

- ONE self-bootstrapping `LindormWorker` in `pylon.workers` (gated by `WORKER__ENABLED`); pylon
  starts it on boot — fire-and-forget, doesn't block `listen()` — and drains it on stop.
- Dynamic dual-cursor, no checkpoint file/table (the container data dir is ephemeral): resume
  backfill by `MAX(enchor_chart_id)`, pull updates by `MAX(modified_at) − lookback`.
  `reResolveFromExisting` re-resolves a touched song's identity against its FULL chart set.
  Seeds lookups first; rebuilds derived layers (counts/setlists/festival) only when `loaded > 0`.
- First backfill is long and runs in the background — progress is in logs
  (`ingest progress {loaded, found, lastChartId}` every 5k), not an endpoint (a once-ever
  "populated" signal doesn't warrant one).
- **Chart issues** (Bridge-style problem list): enchor's `folderIssues`/`metadataIssues`/
  `notesData.chartIssues` are aggregated **by code** into the `ChartIssue` relation (chart × code →
  `count` + `sample`) — one row per code collapses the note firehose (17k `badSustainGap` → count 17000) while keeping the specific folder/metadata problems. `Chart.issueCount` (denormalized total)
  replaced the old `hasIssues` boolean: drives identity ranking (fewer wins), the clean-charts filter
  (`issue_count = 0`), and a cheap badge. Codes are stored verbatim + served label-less via `/config`
  (`issueCodes`); the client i18n-translates each (`issue.<code>`). Canonical set = the contract
  `ISSUE_CODES` constant (harvested from ~640 charts). Search filters by code (`issues` EXISTS) or
  coarse `hasIssues`; the per-chart list rides song detail only (search returns `[]` + `issueCount`).
  Backfill = `scan:load` (reprocess captures) — delta ingest won't re-touch existing charts.

## Setlists (`workers/ingest/setlist/`) — rebuild with `runners/run-setlists.ts`

- **Two membership sources, ONE identity.** A `SetlistSong` row comes either from a **chart's `source`
  pack tag** (enchor) or from the **curated wiki tracklist** (`data/tracklists.json`). The wiki is
  authoritative for placement: a wiki-listed song lands in the game's `official` child, everything else
  we have for that game lands in `store`. ⚠ **Both loops in `build-setlists` MUST key on the resolved
  catalog `songId` (via `matchSong`)** — an earlier version tested wiki membership with the raw
  `songKey`, which disagrees with `matchSong` on feat.-artist credits, so the same song landed in BOTH
  `official` (wiki row) and `store` (chart row) and the parent union showed it twice. Keep the single
  identity.
- **`matchSong` is feat.-aware** (`match-catalog.ts`): exact `songKey` → same-folded-artist fuzzy
  (≥0.9) → **feat. fallback** (index by folded base name with a trailing `feat.`/`ft.`/`featuring`
  clause stripped; accept only if the curated artist is the primary OR a _credited feature_). This is
  what links wiki "Recession / **Noelle LeBlanc**" to the catalog's "Recession (feat. Noelle LeBlanc…) /
  **Jeff Allen**". Only explicit feat clauses count — a "(… **Cover**)" parenthetical must NOT
  contribute featured artists (real false-positive: "Uptown Funk (Mark Ronson & Bruno Mars Cover)").
- **Uncharted entries are STORED but HIDDEN** (PO, 2026-07-13). A tracklist song with no chart on
  enchor keeps its `song_id: null` row (data preserved), but `setlist-songs-handler` serves only
  `song_id IS NOT NULL` and `refresh-setlist-counts` counts only matched — so `song_count` always
  agrees with what's shown. No dead, unclickable cards. (~142 such entries.)
- ⚠ `matchSong` + `refreshSetlistCounts` are **shared with the festival worker**
  (`ingest/festival/build-festival.ts`), so these rules apply to the Festival lists too.

## Enrichment workers

- External music-service links + artist images, as extra `LindormWorker`s in `pylon.workers`
  (gated per-provider by `ENRICHMENT__*__ENABLED`; keyless, free). OFF in the schema so dev/test never
  hit external APIs, ON in `production.yml` (all three). Each walks a batch of popular-first songs/
  artists per interval and self-throttles under the provider's burst limit (Deezer ~200ms, Apple
  ~3.5s — the pacer, Odesli ~6s).
- **Providers**: Deezer (artist `picture_xl` + track link) and Apple (`appleMusic` + conditional
  `itunes` store + stable preview) have **direct clients**. **Odesli/song.link** fills long-tail
  providers we have no client for (`tidal, spotify, youtube, napster, soundcloud`), seeded off a
  matched Apple/Deezer link — best-effort, link-only (no embed). Spotify was dropped as a direct
  provider (Web API needs Premium); YouTube dropped (quota).
- **Provider priority: Apple > Deezer, for everything.** Where both offer the same field, Apple wins
  and Deezer only fills what Apple lacks. Album covers already do this: `setCover` (enrich/workers.ts)
  upgrades a Deezer cover to Apple's (`OVER_ENCHOR_DEEZER`); Deezer only overwrites the enchor default
  (`OVER_ENCHOR`). Same rule applies to any future provider-sourced metadata (album title, year,
  canonical names). Exception by AVAILABILITY, not preference: artist images stay Deezer (`picture_xl`,
  free) — the keyless iTunes Search API returns no artist photo (verified: a `musicArtist` result has
  no artwork field). Apple's artist artwork lives on the keyed Apple Music / MusicKit API (JWT); we
  deliberately stay keyless/free, so that's a deferred upgrade path, not a current provider.
- **Album/song cover art** is enriched onto `Album.artUrl` + propagated to the album's songs (album-
  less singles get their own match's cover): Deezer `album.cover_xl`, Apple `artworkUrl100` upscaled
  to 600×600. So every song on an album shows ONE consistent cover, not per-chart enchor art. The
  enchor URL (built at ingest) is the fallback that a provider cover replaces.
- **`SongLink`** (one row per `(song, provider)`) is the store + per-worker cursor: `matched`/
  `no_match`/`error` rows mean "already tried". Odesli's per-song cursor is a sentinel
  `provider='odesli'` row (url null), filtered from the API by `utils/providers.ts` DISPLAY_PROVIDERS;
  its misses re-query after `ttlDays` (~90d). The proxy computes `embedUrl` from the stored link
  (`utils/embed-url.ts`); Deezer/Apple embed, the rest are link-only. Verify live via
  `workers/enrich/runners/run-enrich.ts`.
- **Raw-capture (DB-loss rebuild):** each provider client is a factory
  (`createDeezer/Apple/OdesliClient({rawDir, offline})`, mirroring `createEnchorClient`) that attaches
  the ingest file-capture middleware, writing every response to the shared host-namespaced
  `enrichment.rawDir` (default `data/raw`, same tree as enchor/festival). So a DB loss rebuilds from
  disk instead of re-hammering the providers. Clients stay config-free (built in `workers/enrich/
workers.ts` from config) so the pure `odesli-client` test imports without pylon secrets. Only
  responses fetched AFTER this landed (2026-07-05) are on disk; anything enriched earlier re-fetches
  (and captures) on a rebuild.

## Gotchas / workarounds (bite in builds/tests, hidden in dev because tsx runs `src`)

- vitest externalizes registry-installed `@lindorm` copies as native ESM → route-scan tests break;
  fix with `test.server.deps.inline: [/@lindorm\/(pylon|scanner)/]` in the vitest config. Only bites the
  REGISTRY install — harmless under the current `file:` symlinks; re-check when back on the registry.
- tsc doesn't copy JSON assets; the proxy `build` `cp`s setlist data into dist and `rm -rf dist` first.
- Fixed upstream 2026-07-03, workarounds removed: pylon route scanner importing `.js.map`, `EntityScanner`
  ENOENT on empty scan dirs, and the `sliding` rate-limit `timestamps[]` deserialization. History in
  `.tmp/docs/lindorm-ecosystem-findings.md`.

## Pointers

- **`TODO.md`** (repo root, next to this file): the outstanding-work tracker — pending threads +
  follow-ups so a `/clear` loses nothing. Add a line as it comes up; tick it off when done.
- **Worklog** (chronological work + decisions; read it after a compact to catch up):
  `.tmp/docs/worklog.md` — update at each milestone, newest-first.
- **`@lindorm` findings → the lindorm monorepo TODO: `/Users/jonn/Projects/lindorm/TODO-MONOREPO.md`**
  (canonical tracker, outside this repo — see the STOP rule above). The old
  `.tmp/docs/lindorm-ecosystem-findings.md` (gitignored) is HISTORY ONLY now; don't append there.
- `.tmp/docs/` is gitignored scratch (docs moved out of a tracked `docs/`).
- Roadmap (corrected 2026-07-13 — the old line listed two things as pending that were already BUILT;
  verify against the code before quoting a roadmap):
  - ~~catalog enrichment~~ **DONE** (Deezer + Apple + Odesli links + artist images; `.tmp/docs/enrichment-plan.md`)
  - ~~client~~ **DONE** (web + desktop; `.tmp/docs/client-plan.md`) — incl. downloads, bulk download,
    local-library scan, 12 locales, and **packaging** for mac/win/linux (Phase 8, `389767e`).
  - ~~cache search/browse~~ **DONE** — every search/browse/detail route carries pylon `useCache("1d","public")`
    (30 routes). Deliberately UNcached: `cdn`, `config`, `stats`, and the two user-specific `library/*`
    routes. (NB proteus caches repository reads; `queryBuilder` reads — search/browse relevance — are not
    proteus-cached, which is exactly why the HTTP-level `useCache` matters.)
  - ~~setlist/DLC ingestion~~ **DONE** — `workers/ingest/setlist/` builds 97 setlists: 22 game parents each
    split into `official` (disc) + **`store` (= the DLC layer)**, plus `bonus`/`demo`/`tutorial`/`track`,
    22 custom lists, and the 2 Fortnite Festival leaves.
  - **NEXT: deploy the proxy** (Podman + Caddy + Hetzner — designed, not shipped; the packaged desktop app
    still points at `localhost:53000`), then **users (OIDC IdP)** — Phase 2 (login, subscriptions,
    cross-device sync; unlocks the deferred "play this next" queue + multi-country enrichment).
- Backlog:
  - **Responsive-pages audit — DONE (2026-07-08).** Swept every page for phone layout; all responsive
    (grid `SONG_CARD_COLUMNS` xs:1/md:2/lg:3, `DetailHeader` stacks `{xs:"column",sm:"row"}`, filter
    rows `flexWrap`, `minWidth:0` throughout). The **ChartTable** (the known wide-table offender) now
    renders stacked cards below `sm` and the table (in a `TableContainer`) at `sm`+ — the pattern to
    reuse if another dense table appears. (Author/instrument highlighting on song cards, if wanted, is
    a separate follow-up — not a layout issue.)
  - **"Play this next" list** — a personal reminder/queue the user builds while mobile ("out and
    about"), to play later. v1 can be device-local (localStorage web / local store desktop, no auth);
    cross-device add-on-phone-play-on-desktop needs sync → rides Phase 2 (OIDC IdP + per-user data).
    Decide storage + shape (ordered list of songKeys) when picked up.
  - **Multi-country enrichment (needs `User.country` + `User.locale`)** — provider storefronts are
    hardcoded to US in the enrichment clients (e.g. Apple's `country` param, Odesli's `userCountry`),
    which resolves wrong links for non-US users. **When building this, first audit the enrichment
    clients for ALL hardcoded storefront/country/region values — more may have been added since this
    note.** Fix: query US first, then the DISTINCT set of countries our users actually have — so the
    User entity (lands with Phase 2 OIDC IdP) needs a `country` (and probably `locale`) column to
    source that set from the DB. `SongLink` already carries a `country` column (`NOT NULL DEFAULT
'US'`), so today's links are all stamped 'US'; the remaining work is to (a) query the extra
    countries, (b) extend the unique constraint from `(song, provider)` to `(song, provider, country)`
    so multiple markets coexist, and (c) serve with the caller's country → 'US' fallback. Deferred
    until users exist.
