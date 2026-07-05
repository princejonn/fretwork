import type { DownloadService } from "@fretwork/platform";

/**
 * Web implementation of the platform DownloadService: navigate the browser to the proxy's
 * `downloadUrl` via a transient anchor, so the `.sng` streams straight from enchor's CDN (the proxy
 * stays out of the media path). Wired to the download UI in a later milestone.
 */
export const browserDownloadService: DownloadService = {
  async download(url, name) {
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = name;
    anchor.rel = "noopener";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  },
};
