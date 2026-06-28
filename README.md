# Fretwork

A rhythm-game chart search/download app: a **React + Electron** desktop client plus a
**caching proxy API** in front of [`api.enchor.us`](https://api.enchor.us). Successor to
**Bridge** (the current Angular app). All TypeScript (ESM), built on the in-house
`@lindorm/*` stack.

The complete design lives in [`docs/`](./docs/README.md) — it is the source of truth.

## Layout

```
apps/
  proxy/        # Pylon API + @lindorm/worker ingest → Docker image (GHCR)   [M1+]
  desktop/      # Electron + React (electron-vite + electron-builder)        [later]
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
```

## Status

**M0 — monorepo skeleton** (this commit): buildable workspace, shared TS/lint config,
CI, release-please. `contract` and `core` are stubs.

Next: **M1** — `packages/contract` (the real zod `/search` schema, docs/10) + the
`apps/proxy` Pylon skeleton (create-pylon). Then **M2** — the raw-capture scanner
(`@lindorm/worker`, docs/21 Phase 1).
