import type { DownloadService } from "@fretwork/platform";

/**
 * Web implementation of the platform DownloadService: navigate the browser to the proxy's `downloadUrl`
 * via a transient anchor, so the `.sng` streams straight from enchor's CDN (the proxy stays out of the
 * media path). A browser download lands in the user's Downloads folder as the raw `.sng`, so `destFolder`
 * (and the extraction + lyrics injection, which need filesystem control) are ignored. **Unwired today** (web is browse-only — `browserPlatform` omits
 * `downloadService`); kept for when web downloads are enabled.
 */
export const browserDownloadService: DownloadService = {
  async download({ url, name }) {
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${name}.sng`;
    anchor.rel = "noopener";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    return { path: name };
  },
};
