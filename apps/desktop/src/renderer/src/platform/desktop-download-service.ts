import {
  DownloadError,
  type DownloadErrorReason,
  type DownloadService,
} from "@fretwork/platform";

// Electron serializes a thrown Error's MESSAGE across IPC (prefixed with "Error invoking remote
// method…"), so match on substrings of our coded messages.
const reasonFromMessage = (message: string): DownloadErrorReason =>
  message.includes("already-exists")
    ? "already-exists"
    : message.includes("http-") || message.includes("fetch")
      ? "network"
      : "unknown";

/** The renderer-side {@link DownloadService} — forwards to the preload IPC bridge and maps a coded
 *  rejection to a typed {@link DownloadError} so the UI can show a specific message. */
export const desktopDownloadService: DownloadService = {
  download: async (request) => {
    try {
      return await window.fretwork.download.chart(request);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      throw new DownloadError(reasonFromMessage(message));
    }
  },
};
