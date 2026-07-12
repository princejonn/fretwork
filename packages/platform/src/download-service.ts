/** What the host needs to download one chart. The renderer resolves these from the chart + the user's
 *  settings (the proxy-built `url`, the default library folder, the naming-template result, the `.sng`
 *  vs folder preference); the host writes it to disk. The URL is always the proxy's `downloadUrl` — the
 *  client never constructs a CDN URL. */
export interface DownloadRequest {
  /** The proxy's `downloadUrl` for the chart (`<md5>.sng` / `<md5>_novideo.sng`). */
  url: string;
  /** Absolute path of the library folder to download into (the user's default target). */
  destFolder: string;
  /** Resolved (unsanitized) folder/file name from the naming template, e.g. "Metallica - One (Harmonix)".
   *  The host sanitizes it for the filesystem. */
  name: string;
  /** Write a single `.sng` file (true) or an extracted chart folder (false). */
  isSng: boolean;
}

/** Where the chart landed. */
export interface DownloadResult {
  /** Absolute path written (the `.sng` file or the extracted folder). */
  path: string;
}

/** Reason a download failed, so the client can show a specific message. */
export type DownloadErrorReason = "already-exists" | "no-folder" | "network" | "unknown";

export class DownloadError extends Error {
  readonly reason: DownloadErrorReason;
  constructor(reason: DownloadErrorReason) {
    super(reason);
    this.name = "DownloadError";
    this.reason = reason;
  }
}

/**
 * Downloads a chart into the local Clone Hero library. Desktop-only (main-process fetch + write over
 * IPC); web has no implementation, so its absence keeps the download UI off. Rejects with a
 * {@link DownloadError} on a known failure (already installed, no target folder, network).
 */
export interface DownloadService {
  download(request: DownloadRequest): Promise<DownloadResult>;
}
