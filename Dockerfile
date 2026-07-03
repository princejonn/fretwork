# syntax=docker/dockerfile:1
# Multi-stage build for @fretwork/proxy (npm workspaces + turbo).

# ---- builder: install workspace deps, then build core → contract → proxy ----
FROM node:24-slim AS builder
WORKDIR /app

# Manifests first for a cached install layer (only re-installs when they change).
COPY package.json package-lock.json ./
COPY apps/proxy/package.json apps/proxy/
COPY packages/core/package.json packages/core/
COPY packages/contract/package.json packages/contract/
RUN npm ci

# Sources, then build the whole graph (turbo respects the dep order; the proxy's
# build also copies its runtime JSON assets — the setlist data — into dist).
COPY . .
RUN npm run build

# Drop dev dependencies so only the runtime deps land in the final image.
RUN npm prune --omit=dev

# ---- runtime: slim image with the built output + prod deps + baked config ----
FROM node:24-slim AS runtime
ENV NODE_ENV=production
WORKDIR /app

# Runtime deps + the built workspace (proxy dist + the @fretwork/* packages it
# links to) + the baked config defaults.
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/packages ./packages
COPY --from=builder /app/apps/proxy/package.json ./apps/proxy/package.json
COPY --from=builder /app/apps/proxy/dist ./apps/proxy/dist
COPY --from=builder /app/apps/proxy/config ./apps/proxy/config

# node-config reads ./config relative to the working dir, so run from the proxy: it
# loads the baked default.yml + production.yml. Override with env vars (POSTGRES__URL,
# REDIS__URL, WORKER__ENABLED, LOGGER__LEVEL, …) or a mounted config/local.yml overlay.
WORKDIR /app/apps/proxy
EXPOSE 3000

# Liveness only — is the process alive and the HTTP server accepting connections?
# /health is a pure 204 (no DB, no backfill), so this is purely a "restart if wedged"
# signal. Startup: ping every 1s for up to 2min (start-interval/start-period) so it
# flips healthy within a second of listening, and gives up only if boot truly hangs.
# Steady state: a long interval with generous retries so a transient blip won't restart.
HEALTHCHECK --start-period=120s --start-interval=1s --interval=60s --timeout=2s --retries=5 \
  CMD node -e "const p=process.env.SERVER__PORT||3000;fetch('http://127.0.0.1:'+p+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "dist/index.js"]
