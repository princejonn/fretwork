import { readFile } from "node:fs/promises";
import { join, normalize, sep } from "node:path";
import { protocol } from "electron";

/**
 * The single origin the PACKAGED renderer runs under. In dev electron-vite serves over http (HMR);
 * in a packaged app there's no server, so we serve the built renderer over a custom `app://` scheme.
 * This gives a clean, secure SPA origin AND makes the i18n http-backend's `/locales/…` fetch work
 * (a `file://` origin blocks fetch + can't resolve absolute paths). HashRouter keeps every route on
 * this one document, so the handler only ever serves real files (index.html, assets, /locales).
 */
export const APP_ORIGIN = "app://bundle";

/**
 * The proxy origin the packaged renderer talks to — kept in sync with the renderer's `API_BASE_URL`
 * (config.ts). Pre-deploy this is the local dev proxy; swap BOTH for the deployed origin at release.
 */
const API_ORIGIN = "http://localhost:53000";

/**
 * Content-Security-Policy for the packaged renderer (electron-plan.md §2). Set as a response header
 * on every `app://` reply. Miss an origin and images / the API / the Listen embeds break silently
 * (dev has no CSP, so these only bite the packaged app). Image sources, by kind:
 * - `*.enchor.us` — album/song art (`files.`) AND instrument icons (`static.`).
 * - `*.dzcdn.net` / `*.mzstatic.com` — enriched covers + artist images from Deezer / Apple.
 * - the proxy origin — setlist art it serves under `/cdn/…` (+ the API + audio previews).
 * `frame-src` allows the Deezer + Apple Music embed players (utils/embed-url.ts); `style-src
 * 'unsafe-inline'` is required by Emotion (MUI).
 */
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' https://*.enchor.us https://*.dzcdn.net https://*.mzstatic.com ${API_ORIGIN} data:`,
  `media-src 'self' ${API_ORIGIN} https://*.enchor.us`,
  `connect-src 'self' ${API_ORIGIN} https://*.enchor.us`,
  "frame-src https://widget.deezer.com https://embed.music.apple.com",
].join("; ");

/** Extension → MIME for the assets the renderer serves (Vite output + locales + fonts). */
const MIME: Record<string, string> = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".map": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
};

/** Register `app://` as a standard, secure, fetch-capable scheme. MUST run BEFORE `app.whenReady`. */
export const registerAppScheme = (): void => {
  protocol.registerSchemesAsPrivileged([
    {
      scheme: "app",
      privileges: { standard: true, secure: true, supportFetchAPI: true },
    },
  ]);
};

/**
 * Serve the built renderer (`rendererDir` = `out/renderer`) over `app://`, with the CSP header. Call
 * once after `app.whenReady`. Paths are contained within `rendererDir` (no `..` traversal); a request
 * that doesn't resolve to a file falls back to `index.html` so the SPA still boots.
 */
export const handleAppScheme = (rendererDir: string): void => {
  const root = normalize(rendererDir);
  const indexHtml = join(root, "index.html");

  const serve = async (file: string, fallbackToIndex: boolean): Promise<Response> => {
    try {
      const body = await readFile(file);
      const ext = file.slice(file.lastIndexOf(".")).toLowerCase();
      return new Response(new Uint8Array(body), {
        headers: {
          "content-type": MIME[ext] ?? "application/octet-stream",
          "content-security-policy": CSP,
        },
      });
    } catch {
      if (!fallbackToIndex) return new Response("Not found", { status: 404 });
      const html = await readFile(indexHtml);
      return new Response(new Uint8Array(html), {
        headers: { "content-type": "text/html", "content-security-policy": CSP },
      });
    }
  };

  protocol.handle("app", (request) => {
    const { pathname } = new URL(request.url);
    const rel = decodeURIComponent(pathname).replace(/^\/+/, "");
    const resolved = normalize(join(root, rel || "index.html"));
    // Contain within the renderer dir; anything escaping (or the bare origin) → the SPA shell.
    if (rel === "" || !resolved.startsWith(root + sep)) return serve(indexHtml, true);
    return serve(resolved, true);
  });
};
