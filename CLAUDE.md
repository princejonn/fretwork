# Fretwork proxy — Claude working context

**Read this first.** The durable project context that survives compaction: **architecture, conventions,
strategy, and gotchas — the _why_ and the _how_.** Keep it current: whenever a decision, convention, or
gotcha lands, add it here (same discipline as committing). Personal/cross-conversation notes live in
Claude memory; project facts that belong with the code live here.

> ### ⛔ NO STATUS IN THIS FILE
>
> **Nothing here may be capable of becoming false through progress.** No roadmap, no phase numbers, no
> `DONE`/`BUILT`/`PENDING`/`next`, no backlog, no "not yet". This file is re-read fresh after every
> `/clear`, so a stale status here doesn't merely rot — it actively misleads the next decision.
>
> This has already bitten us twice: a stale roadmap line claimed _cache search/browse_ and _setlist/DLC
> ingestion_ were still pending when both had long been built, and the client section claimed Electron
> "phases 6/7/8 remain" after all three had shipped. Both were quoted back as fact.
>
> If a statement has a **done / pending / next** quality, it does NOT belong here:
>
> - **what's next + what's still pending** → **`TODO.md`** (the roadmap + outstanding-work tracker)
> - **what we did, and why** → **`.tmp/docs/worklog.md`** (chronological, newest-first)
>
> Write **facts, not progress**. ✅ "the proxy builds `downloadUrl` as the `_novideo` variant when a chart
> has a video background" (durable). ❌ "video download isn't wired up yet" (rots the moment it is).

**Context is cleared between tasks.** The PO expects to be able to `/clear` at any point, so nothing may
live only in the conversation. When a task spawns side-threads or follow-ups, capture each in `TODO.md`
(next to this file) the moment it's raised. Split of responsibility: **`CLAUDE.md`** = durable facts /
conventions / strategy, **no status** · **`TODO.md`** = the roadmap + what's still pending ·
**`.tmp/docs/worklog.md`** = chronological _done_ + decisions history. Read `TODO.md` + the worklog first
after a clear to pick back up.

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
- Auth is deliberately deferred to a dedicated **OIDC IdP**, where the proxy becomes a resource server.
  A full users/auth model was built once and deliberately removed before v1 — the as-built design is
  kept (`.tmp/docs/users-and-auth-asbuilt-DEFERRED.md`) so it can be revived rather than redesigned.

## Client — web + desktop

- React + Electron client, in this monorepo — `apps/web`, `apps/desktop`, the shared renderer
  `packages/app` (`FretworkApp`), + `packages/ui` + `api-client` + `platform`. Apple Music/Spotify
  feel: standard left sidebar, browse-first + image-rich (album art), NOT Bridge-like. (The phased
  build plan lives in `.tmp/docs/client-plan.md`; what's still pending is in `TODO.md`.)
- Stack: Vite, React Router + use-query-params, TanStack Query, MUI + Emotion, `@lindorm/conduit`
  - `@lindorm/errors`, Storybook. `ui`/`api-client` stay platform-agnostic; platform capabilities
    are injected via `packages/platform` (presence = feature gate; e.g. `libraryScanner`/`fileSystem`
    are desktop-only).
- v1 is public: browse/search/download + (desktop) local library scan/management — **no auth
  needed**. Phase 2 (OIDC IdP) _enhances_ with login + subscriptions + cross-device sync; it does
  NOT gate the local features. Full plan: `.tmp/docs/client-plan.md`.
- **Chart downloads come in two variants, and the proxy owns both URLs.** enchor serves a chart at
  `<base>/<md5>.sng`; when it has a video background, `<base>/<md5>_novideo.sng` is the same chart with
  the (large) video stripped — **10–30× smaller** (verified: 46 MB vs 1.6 MB). `Chart.downloadUrl` is a
  STORED column, baked to the `_novideo` variant at ingest, so it is always the video-stripped default.
  The opt-in with-video URL rides the chart DTO as **`videoDownloadUrl`** — _derived at projection time_
  from `md5` + `hasVideoBackground` (no second column, hence no migration), null when the chart has no
  video. The client selects it via the **`downloadVideos`** setting (**defaults ON** — Bridge parity;
  ~7.4% of charts have video). ⚠ The client must NEVER string-strip `_novideo` to get the video URL —
  media URLs are the proxy's (a CDN move is a `media.baseUrl` change, not a client release). Downloading
  the video does NOT affect installed-matching: `contentKey` is video-invariant and the desktop scanner
  strips video files before fingerprinting. The chart-preview player deliberately uses the `_novideo`
  URL (the renderer ignores the video track).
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
- **Every page is phone-responsive; a DENSE TABLE is the one thing that isn't automatically.** The
  page-level grids/headers/filter rows already handle it (auto-fill grids, `DetailHeader` stacks
  `{xs:"column",sm:"row"}`, filter rows `flexWrap`, `minWidth:0` throughout). A wide table can't reflow,
  so **`ChartTable` is the reference pattern: stacked cards below `sm`, the real table (inside a
  `TableContainer`) at `sm`+.** Reuse that shape for any new dense table rather than inventing one.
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
  Non-English copy is machine-quality (a native review is tracked in `TODO.md`).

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

## Lyrics (LRCLIB → chart injection)

- **Lyrics are a property of the SONG, not the chart.** Every chart of a song shares the same words, and
  LRCLIB matches on artist+title+duration (= song identity). So `SongLyrics` is **one row per song**
  (unique on `song_id`, unbounded `text` for the LRC), NOT a column on the 93k-row `chart` table — which
  would duplicate the blob per chart, re-ask LRCLIB per chart, and need an `ALTER` on a big table (the
  `synchronize` hang). Same cursor design as `SongLink`: `matched`/`no_match`/`error` + `attempts` +
  `enrichedAt`, so a miss is recorded and not retried until `ttlDays`.
- **The proxy supplies the DATA; the CLIENT does the injection.** We're a metadata-only proxy (downloads
  go client→enchor CDN, we never host or modify chart files), so the injection half is inherently
  desktop-main, at download time. Proxy: `GET /v1/songs/:songId/lyrics` (only `status='matched'` rows;
  404 = no lyrics, the ORDINARY case). Renderer (`DownloadProvider`) fetches the LRC and passes it in
  `DownloadRequest.lyrics`; main just writes what it's given.
- **Two lyrics reads, by shape of the need.** The single-song `GET /v1/songs/:songId/lyrics` serves the
  whole match (`plainLyrics`/`duration`/`lrclibId` too) for the download path. **`POST /v1/library/lyrics`**
  is the BATCH read for charts ALREADY INSTALLED (Bridge's `ilsGetChartsMissing`): scan → `POST
/v1/library/resolve` → ≤200 song ids → `[{songId, syncedLyrics}]`. It serves ONLY what can actually be
  injected — `status='matched'` AND synced AND not instrumental, all pushed into the WHERE — and a song
  with no usable lyrics is simply ABSENT (no nulls, no 404), so `length` reads as "we have lyrics for N
  of them". Like every `/v1/library/*` route it is **NOT cached**: the cache key is the body, and the body
  is one user's library, so it would store a multi-KB LRC payload per unique library and never hit.
  (`/v1/songs/charts` IS cached because its body enumerates a SHARED collection.)
- **Two-tier match**: exact `/api/get` (artist+title+duration) → `/api/search` fallback validated through
  the existing `isSongMatch`. The fallback is worth it (~1 in 4 of our matches) but is SLOW (~6s/call), so
  a full catalog pass is days of background running.
- ⚠ **`baseURL` must be a BARE HOST.** A leading-slash path replaces the base path per standard URL
  resolution, so `baseURL: "https://lrclib.net/api"` + `get("/get")` resolves to `lrclib.net/get` — **the
  WEBSITE, which answers 200 OK with HTML**, never a 404. Nothing throws, the truthy unparsed string
  stores as a "match", and every lookup looks like a hit (this produced a fake 100% hit rate once).
  `lrclib-client` therefore uses a bare-host baseURL + `/api/*` paths, **plus a guard that a record
  without a numeric LRCLIB `id` can never be stored as a match.** Deezer/Apple only dodge this because
  their baseURLs happen to be bare hosts — watch it on any new provider.
- ⚠ **WRONG-LANGUAGE / WRONG-RECORDING LYRICS ARE UNACCEPTABLE (PO, 2026-07-13).** Lyrics get a stricter
  matcher than links do: **`lyric-title-match.ts` `lyricTitleMatches`**, applied to BOTH LRCLIB tiers.
  Why it's needed: **`fold()` DROPS parentheticals** (`\([^)]*\)` → " "), so "LATATA" and "LATATA
  (Japanese ver.)" both fold to `latata` and `isSongMatch` happily accepts — which is CORRECT for linking
  a song to Deezer/Apple (it is the same song) and WRONG for lyrics (different language, different words).
  The rule: base titles must fold-match AND the qualifier sets must be equal, **except feat.-credits**
  (a performer, not a different recording). Everything else — `(Japanese ver.)`, `(Live)`, `(Acoustic)`,
  `- 2011 Remaster`, `(Karaoke)`, `(Sped Up)` — is rejected, in BOTH directions (a live chart must not
  take the studio words either). We do NOT enumerate markers: anything that isn't a feat.-credit is
  treated as a different recording. **Losing a match costs coverage; taking a wrong one puts the wrong
  words in someone's game.** Re-audit stored rows with `runners/purge-bad-lyrics.ts` (deletes offenders
  so the worker re-queries them).
- ⚠ **ms→ticks needs a REAL tempo map** (`main/lyrics/tempo-map.ts`): a piecewise curve over ALL tempo
  events. Bridge converts with a SINGLE bpm (the first tempo event) — correct only for a constant-tempo
  chart; every later tempo change bends the curve, so lyrics drift progressively out of sync.
- **contentKey is invariant under injection** (VERIFIED, not assumed): scan-chart's `instruments`/
  `noteCounts` only ever cover the 10 FRET instruments — of 400 real charts scanned, 332 have vocals and
  **none** list vocals as an instrument. So injecting `[Events]` lyrics / a `PART VOCALS` track moves the
  **md5** but never the **contentKey** → installed-matching survives. Proven end-to-end (download → inject
  → rescan → same contentKey, md5 changed).
- **Never overwrite a charter's own lyrics**: injection is gated on `chart.flags.hasLyrics === false`.
  Injection happens in the temp dir BEFORE the atomic rename, and a lyrics failure never fails the
  download (the chart is the point; lyrics are a bonus).
- Setting: **`downloadLyrics`, defaults ON** (PO, 2026-07-14, after verifying in-game). It rewrites the
  chart's notes file, but only ever ADDS to a chart that has none — a chart with the charter's own lyrics
  is never touched, and a chart we have no lyrics for downloads unchanged — so the worst case is "no
  different from before".
- **Already-installed charts get lyrics too** (a Bridge library never went through our downloader). The
  desktop scanner therefore reports `path` (the chart's absolute FOLDER — the write handle) and
  `hasLyrics` (scan-chart `notesData.hasLyrics`) on every `ScannedLibraryChart`, and the
  **`lyricsInjector`** platform capability (desktop-only, presence = the feature gate) takes a batch of
  `{path, lrc}` → one `LyricsInjectResult` per chart (`path` + `injected` + `status` + a `message`), so
  one bad chart never aborts the batch. Main stays DUMB: the renderer resolves the LRC from the proxy,
  picks the charts, and **must skip `hasLyrics: true`** — injection REPLACES the notes file's lyric
  events, so injecting into a chart with the charter's own words destroys them. (Real library: 1588 of
  1756 charts already have lyrics.)
- ⚠ **LRC timing is anchored to the COMMERCIAL recording, a chart's audio is a different rip** — so
  injected lyrics run EARLY by a per-chart **2–6 s** (measured). The correction is a manual per-chart
  **`offsetMs`** nudge (positive = later), Bridge's model: it rides `LyricsInjectRequest.offsetMs` /
  `DownloadRequest.lyricsOffsetMs` into `parseLrc`, on TOP of the LRC's own `[offset:]` tag. There is no
  right global constant — the offset varies per chart.
- **Injection is UNDOABLE: `lyricsInjector.remove(paths)` → `removeLyrics` (`main/lyrics/remove-lyrics.ts`),
  the exact inverse.** `.mid`: drop the `PART VOCALS` track (matched by its `FF 03` name) + fix the header
  track count; `.chart`: strip the `lyric`/`phrase_start`/`phrase_end` events, dropping an `[Events]`
  section the strip leaves empty. Both land BYTE-IDENTICAL on the pre-injection file — so the undo
  restores the chart's original md5, not just its contentKey. Remove → re-inject is how a bad offset is
  fixed.
- 🚨 **The `not-ours` guard — never delete a charter's vocals chart.** Ours is SYNTHETIC (LRC times LINES,
  so every fabricated word note is the same pitch, `VOCAL_NOTE` 60, under `PHRASE_NOTE` 105 markers); a
  charter's is a real MELODY. `remove-midi.ts` therefore refuses any `PART VOCALS` whose melodic pitches
  (< 100 — markers are ignored) aren't ALL `VOCAL_NOTE`, and a refusal vetoes the WHOLE folder, `.chart`
  included (a `.chart`'s lyric events carry no such fingerprint, so the folder is judged by its strongest
  evidence). Status `not-ours`, nothing written. The guard is deliberately stricter than "4+ distinct
  pitches = theirs": a bare count would delete a near-flat charted part (a rap, a chant), and refusing a
  removal is recoverable while deleting someone's vocals chart is not.
- ⚠ `apps/desktop/src/main/scanner.ts` has a `CACHE_VERSION` — bump it whenever `ScannedLibraryChart`
  changes shape, or every existing user's cached records come back missing the new fields.
- **We do NOT write `song.ini` on injection, and shouldn't (settled 2026-07-14 — don't re-raise).**
  There is **no `lyrics` field** in the format; the only vocals-related key is **`diff_vocals`, which is a
  DIFFICULTY RATING for a playable vocals chart**, not a "has lyrics" flag. Two reasons to leave it alone:
  (1) it isn't needed — measured on 500 real charts, **51 have working lyrics with no `diff_vocals` at
  all** (all 22 lyric-less charts also lack it), so `song.ini` plainly doesn't gate lyrics; the chart file
  does. (2) Writing it would LIE: LRC gives line-level timings only, so our `PART VOCALS` pitches are
  fabricated (every word = note 60, spread evenly across the line). Clone Hero ignores vocals, but **YARG
  does not** — it would present that synthetic chart as a real one. Bridge doesn't touch `song.ini` either. LRCLIB covers only ~41% of lyric-less songs, so "charts that COULD
  get lyrics" wildly overstates what we can deliver — a library can hold 168 lyric-less charts and we may
  have lyrics for NONE of them. So the Library's "Add lyrics (N)" action counts only charts the proxy has
  CONFIRMED it can serve (**`POST /v1/library/lyrics/available`** — the ids-only twin of
  `/v1/library/lyrics`, same WHERE so the two can never disagree), and the button does not exist at zero.
  Ids-only because counting via the full endpoint would haul every multi-KB LRC across on page load. A
  failed probe ⇒ offer nothing (never a button that dies on click).
- **Targeted enrichment**: the lyrics worker's queue is catalog-wide + popularity-first, so one user's
  library sits behind ~35k songs. `enrichLyrics(..., onlySongIds)` + `runners/run-lyrics-for-songs.ts`
  (contentKeys → song ids → enrich exactly those) is how you make a specific library's charts fixable.

## Downloads are ALWAYS extracted to a folder — there is no `.sng` mode

**A downloaded chart is always an extracted FOLDER.** enchor serves `.sng` archives and we unpack them
with `parse-sng` (generating `song.ini`), but we deliberately do NOT offer "keep it as a single `.sng`"
— the `isSng` setting was **removed** (PO, 2026-07-13). Reason: `parse-sng` exports only `SngStream`, a
READER with no writer, so a `.sng` is an **opaque archive we cannot extend**. Anything that enriches a
downloaded chart — lyrics injection today, album art or whatever comes next — is impossible on a `.sng`.
Folder-only keeps every future enhancement automatic and cheap; a `.sng` mode would fork every one of
them into a "doesn't work here" branch. (Bridge has the same hole and never solved it.) **Don't
reintroduce a raw-`.sng` download option** without first writing an SNG encoder.

## Gotchas / workarounds (bite in builds/tests, hidden in dev because tsx runs `src`)

- vitest externalizes registry-installed `@lindorm` copies as native ESM → route-scan tests break;
  fix with `test.server.deps.inline: [/@lindorm\/(pylon|scanner)/]` in the vitest config. Only bites the
  REGISTRY install — harmless under the current `file:` symlinks; re-check when back on the registry.
- tsc doesn't copy JSON assets; the proxy `build` `cp`s setlist data into dist and `rm -rf dist` first.
- **`@fretwork/contract` resolves to its BUILT `dist`** (its `exports` map points at `dist/index.d.ts`,
  unlike the other workspace packages, which export `src`). So a new contract type is invisible to every
  dependent's typecheck until `npm run build -w @fretwork/contract` runs — the error reads "has no
  exported member", pointing at a symbol that plainly exists in the source.
- **Catching an API error client-side: match on `err.status`, NEVER `instanceof NotFoundError`.** Conduit
  reconstructs the proxy's error envelope into a real `@lindorm/errors` instance, but built from ITS copy
  of the module — under vitest that's a different module instance than the test/source imports, so
  `instanceof` is `false` while `constructor.name` is `"NotFoundError"` (verified). `status` lives on
  `LindormError` and survives the boundary. `api-client`'s `getSongLyrics` (404 → null) does it this way.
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
- **Roadmap + backlog live in `TODO.md`, NOT here** (see the ⛔ rule at the top — a roadmap in this file
  went stale and misled us twice). `TODO.md` is the roadmap; the worklog is the history.
