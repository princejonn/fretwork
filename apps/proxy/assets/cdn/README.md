# Self-hosted image CDN

Files here are served by the proxy at **`/cdn/*`** (pylon `useStatic`, long-cached), so we can host
our own images instead of hot-linking external URLs.

- **Setlist cover art:** drop `setlists/<slug>.<ext>` here → served at `/cdn/setlists/<slug>.<ext>`.
  The proxy points a setlist's `artUrl` at that when a local file exists (else falls back to the
  curated/collage art).

Root resolves to `apps/proxy/assets/cdn/` (the process cwd is `apps/proxy` in dev and in the container).
