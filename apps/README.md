# apps/

Deployable applications (each on its own release-please track).

- **proxy/** — `@lindorm/pylon` API + `@lindorm/worker` ingest in front of
  `api.enchor.us`. Scaffolded with create-pylon; Postgres + Redis (proteus), OIDC auth,
  rate limiting. Ships as a Docker image to GHCR.
- **desktop/** — Electron + React client (electron-vite + electron-builder), added in a
  later phase. Ships installers via GitHub Releases.

Both are referenced by `release-please-config.json`; the desktop track activates once its
`package.json` exists.
