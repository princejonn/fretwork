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
 * video background when the chart has one. This is the DEFAULT we hand out (video backgrounds are
 * 10–30× the size), and it's the URL stored on `Chart.downloadUrl` at ingest.
 */
export const downloadUrl = (md5: string, hasVideoBackground: boolean): string =>
  `${config.media.baseUrl}/${md5}${hasVideoBackground ? "_novideo" : ""}.sng`;

/**
 * The WITH-VIDEO download for a chart that has a video background — enchor serves it at the plain,
 * un-suffixed `<base>/<md5>.sng` (verified: it 200s and is 10–30× the `_novideo` size). null when the
 * chart has no video background (nothing extra to fetch) or has no md5 (pre-md5 rows).
 *
 * The client opts in via the `downloadVideos` setting; it must NEVER derive this by string-stripping
 * `_novideo` off `downloadUrl` — the proxy owns media URLs (a CDN move is a `media.baseUrl` change,
 * not a client release). Downloading the video does NOT affect installed-matching: `contentKey` is
 * video-invariant and the desktop scanner strips video files before fingerprinting.
 */
export const videoDownloadUrl = (
  md5: string | null,
  hasVideoBackground: boolean,
): string | null =>
  hasVideoBackground && md5 ? `${config.media.baseUrl}/${md5}.sng` : null;

/**
 * Our own image CDN (pylon serves `cdn.rootDir` at `/cdn/*`). A curated cover is stored as a
 * base-independent relative `/cdn/setlists/<slug>.<ext>`; prepend the public `cdn.baseUrl` so the
 * client gets a ready URL and a base change is one config edit + re-ingest. A full URL or null passes
 * through unchanged.
 */
export const cdnUrl = (path?: string | null): string | null =>
  path ? (path.startsWith("/") ? `${config.cdn.baseUrl}${path}` : path) : null;
