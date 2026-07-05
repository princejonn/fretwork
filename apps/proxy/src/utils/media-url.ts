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
