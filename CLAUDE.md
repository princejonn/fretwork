# Fretwork proxy — Claude working context

**Read this first.** It's the durable project context that survives compaction; keep it
current — whenever a decision, convention, or gotcha lands, add it here (same discipline as
committing). Personal/cross-conversation notes live in Claude memory; project facts that
belong with the code live here.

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
- Contract schemas are camelCase; snake_case wire is handled by pylon/conduit middleware.
- Route features under `src/features/*` (group by kind: `handlers/`, `query/`); workers under
  `src/workers/*`; cross-feature utils in `src/utils/*`.
- Verify `@lindorm` APIs from the local monorepo source, not READMEs.
- Stay on `main` unless told otherwise. (General commit hygiene — no attribution, commit only when
  asked — lives in the global `~/.claude/CLAUDE.md`.)

## `@lindorm/*` issues — STOP, report, flag, await

If any `@lindorm/*` package misbehaves (bug, crash, surprising behavior): **stop — do not
quietly work around it and continue.** Then: (1) log it to
`.tmp/docs/lindorm-ecosystem-findings.md`, (2) flag it to the user, (3) await an upstream fix —
the user maintains the lindorm monorepo and fixes these at the source. Only apply a workaround
if the user explicitly says to. (The workarounds in "Gotchas" below predate this rule and are
already committed.)

## Boundaries (project-specific — general git/secrets/deps rules are in global `~/.claude/CLAUDE.md`)

- ⚠️ **Migrations are protected:** never edit `src/proteus/postgres/migrations` or change the DB schema
  without explicit sign-off. (Candidate for a write-blocking hook.)
- 🚫 Never work around an `@lindorm` bug — follow the STOP rule above.

## Architecture — v1 is PUBLIC

- No users/auth/sessions/subscriptions. pylon session + kryptos are OFF; amphora is KEK-less.
  `/health` and `/v1/*` are public, no cookies are set.
- That model was built then removed (2026-07-02) and deferred to a dedicated OIDC IdP, where
  the proxy becomes a resource server. As-built design: `.tmp/docs/users-and-auth-asbuilt-DEFERRED.md`.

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
- Rate limit: **token-bucket**, 300/1m per IP, skip `/health`. Keys per `ctx.request.ip`; pylon
  `proxy:true` trusts Caddy's `X-Forwarded-For`. Have Caddy overwrite XFF
  (`header_up X-Forwarded-For {remote_host}`) and publish the container to loopback only, so the
  key can't be spoofed. (NOT `sliding` — see gotchas.)
- Logging/metrics: pylon/proteus already do request/response + DB logging. Only add
  `.info()/.debug()` in handlers for the WHY. pylon's audit log is for POST/PUT entity changes
  (future admin endpoints), NOT general/automation logging.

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

## Gotchas / workarounds (bite in builds/tests, hidden in dev because tsx runs `src`)

- pylon route scanner `import()`s EVERY file in `dist/routes/` → a sibling `.js.map` crashes it
  (`ERR_UNKNOWN_FILE_EXTENSION`). Workaround: `tsconfig.build.json` `inlineSourceMap` (no separate
  `.map`). Also `EntityScanner` ENOENTs on a scanned dir tsc never emits (a `.gitkeep`-only
  folder) → build does `mkdir -p dist/proteus/{redis/entities,postgres/migrations}`.
- pylon `sliding` rate-limit strategy 500s on the redis keyValue source: `RateLimitSliding.timestamps`
  (`Field("array",{arrayType:"timestamp"})`) round-trips as strings and the strategy calls
  `.getTime()` on them. Use `token-bucket` (scalar-only, redis-safe); `fixed` also works.
- vitest externalizes registry-installed `@lindorm` copies as native ESM → route-scan tests break;
  fix with `test.server.deps.inline: [/@lindorm\/(pylon|scanner)/]` in the vitest config.
- tsc doesn't copy JSON assets; the proxy `build` `cp`s setlist data into dist and `rm -rf dist`
  first (stale `.map`/`.d.ts` otherwise linger and break the scanner).
- The user is fixing several of these scanner/source issues upstream in the lindorm monorepo —
  the workarounds revert cleanly once those land.

## Pointers

- `@lindorm` ecosystem friction log: `.tmp/docs/lindorm-ecosystem-findings.md` (gitignored) —
  append new friction there.
- `.tmp/docs/` is gitignored scratch (docs moved out of a tracked `docs/`).
- Roadmap: search gaps → cache search/browse → setlist/DLC ingestion → users (deferred to the IdP).
