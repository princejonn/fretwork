/** What the host needs to download one chart. The renderer resolves these from the chart + the user's
 *  settings (the proxy-built `url`, the default library folder, the naming-template result); the host
 *  writes it to disk. The URL is always the proxy's `downloadUrl` — the client never constructs a CDN URL.
 *
 *  A chart is ALWAYS extracted to a folder. enchor serves `.sng` archives and we unpack them (parse-sng);
 *  we deliberately do NOT offer "keep it as a single `.sng`", because a `.sng` is an opaque archive with
 *  no writer — nothing downstream (lyrics injection today, album art / anything else later) can extend a
 *  chart we can't open. Folder-only keeps every future enhancement possible. */
export interface DownloadRequest {
  /** The proxy's `downloadUrl` for the chart (`<md5>.sng` / `<md5>_novideo.sng`). */
  url: string;
  /** Absolute path of the library folder to download into (the user's default target). */
  destFolder: string;
  /** Resolved (unsanitized) folder name from the naming template, e.g. "Metallica - One (Harmonix)".
   *  The host sanitizes it for the filesystem. */
  name: string;
  /** Synced lyrics (LRC text) to inject into the chart's notes file, or null/absent to inject none.
   *  The RENDERER resolves this (proxy `GET /v1/songs/:songId/lyrics`, gated on the `downloadLyrics`
   *  setting) and hands the text over — the host just writes it, and never talks to the proxy itself. */
  lyrics?: string | null;
  /** Shift the injected lyrics by this many ms (positive = later). LRC is timed to the commercial
   *  recording and a chart's audio is a different rip, so the words land seconds early without a nudge —
   *  see `Settings.lyricsOffsetMs`. Ignored when `lyrics` is absent. */
  lyricsOffsetMs?: number;
}

/** Where the chart landed. */
export interface DownloadResult {
  /** Absolute path of the extracted chart folder. */
  path: string;
  /** Lyrics were injected into the chart's notes file. False when none were supplied, the chart
   *  already had lyrics, or no notes file was found. */
  lyricsInjected?: boolean;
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
