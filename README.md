# Fretwork

A rhythm-game chart search/download app: a **React + Electron** desktop client plus a
**caching proxy API** in front of [`api.enchor.us`](https://api.enchor.us). Successor to
**Bridge** (the current Angular app). All TypeScript (ESM), built on the in-house
`@lindorm/*` stack.

Design docs are kept internally while the project is built; official public documentation
will land here as it matures.

## Layout

```
apps/
  proxy/        # @lindorm/pylon API + @lindorm/worker ingest → Docker image (GHCR)
  desktop/      # Electron + React (electron-vite + electron-builder)   [later]
packages/
  contract/     # shared zod /search request+response schema (server validates, client types)
  core/         # shared domain logic: songKey folding/similarity, preference resolver
```

Monorepo on **npm workspaces + Turborepo**. Tooling lives in the repo — only `node` (≥
24.13) and `npm` are needed globally.

## Develop

```bash
npm install          # install the workspace
npm run build        # turbo: build all packages
npm run typecheck    # turbo: tsc across the workspace
npm run lint         # turbo: eslint
npm run test         # turbo: vitest
npm run dev          # turbo: watch mode

# local infra for the proxy (Postgres + Redis)
npm run -w @fretwork/proxy docker:up
```

## Status

Monorepo skeleton is in place and the `apps/proxy` Pylon service is scaffolded (Postgres +
Redis proteus sources, OIDC auth, rate limiting). `packages/contract` and `packages/core`
are stubs. Next up: the search feature (the shared contract schema + `POST /search`) and
the raw-capture ingest scanner.
