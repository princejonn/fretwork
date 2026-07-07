import { config } from "../pylon/config.js";

/**
 * enchor's file CDN serves album art at `<base>/<albumArtMd5>.jpg` (CORS-open,
 * `cache-control: max-age=14400`). The proxy hands clients the ready URL so it owns the media
 * policy — a future CDN is a one-line `media.baseUrl` change, not a client release.
 */
export const artUrl = (albumArtMd5?: string | null): string | null =>
  albumArtMd5 ? `${config.media.baseUrl}/${albumArtMd5}.jpg` : null;

/**
 * enchor serves the chart at `<base>/<md5>.sng`; the `_novideo` variant strips the (large)
 * video background when the chart has one.
 */
export const downloadUrl = (md5: string, hasVideoBackground: boolean): string =>
  `${config.media.baseUrl}/${md5}${hasVideoBackground ? "_novideo" : ""}.sng`;

/**
 * Our own image CDN (pylon serves `cdn.rootDir` at `/cdn/*`). A curated cover is stored as a
 * base-independent relative `/cdn/setlists/<slug>.<ext>`; prepend the public `cdn.baseUrl` so the
 * client gets a ready URL and a base change is one config edit + re-ingest. A full URL or null passes
 * through unchanged.
 */
export const cdnUrl = (path?: string | null): string | null =>
  path ? (path.startsWith("/") ? `${config.cdn.baseUrl}${path}` : path) : null;
