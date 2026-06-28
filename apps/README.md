# apps/

Deployable applications (each on its own release-please track).

- **proxy/** — Pylon API + `@lindorm/worker` ingest in front of `api.enchor.us`.
  Scaffolded with **create-pylon** in M1 (`npm create @lindorm/pylon`). Ships as a
  Docker image to GHCR. See `docs/02`, `docs/21`, `docs/30`.
- **desktop/** — Electron + React client (electron-vite + electron-builder),
  added in a later phase. Ships installers via GitHub Releases. See `docs/03`.

Both are referenced by `release-please-config.json` already; the tracks activate
once each app's `package.json` exists.
