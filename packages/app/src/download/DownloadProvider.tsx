import { useFetchSongLyrics } from "@fretwork/api-client";
import { DownloadError } from "@fretwork/platform";
import { Alert, Snackbar } from "@mui/material";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type FC,
  type PropsWithChildren,
} from "react";
import { useTranslation } from "react-i18next";
import { useSettings } from "../hooks/use-settings";
import { useInstalledLibrary } from "../library/LibraryProvider";
import { usePlatform } from "../platform/platform-context";
import { resolveChartFolderName } from "../utils/resolve-chart-folder-name";

/** The song fields a download needs (title + artist for the naming template + the item label). */
export interface DownloadSong {
  /** Song id — lyrics are keyed per SONG (`GET /v1/songs/:id/lyrics`), not per chart. */
  id: string;
  name: string;
  artist: string;
}
/** The chart fields a download needs (the proxy url + the primary author). */
export interface DownloadChart {
  id: string;
  /** The default download — always the `_novideo` variant when the chart has a video background. */
  downloadUrl: string;
  /** The WITH-VIDEO download (proxy-supplied), or null when the chart has no video background. Used
   *  instead of `downloadUrl` when the user's `downloadVideos` setting is on. */
  videoDownloadUrl?: string | null;
  authors: string[];
  /** The chart's OWN lyrics flag. We only inject when it's false — a chart that already has lyrics
   *  keeps the charter's, which we must never clobber. */
  flags?: { hasLyrics: boolean };
  /** Stable content fingerprint — the key a per-chart lyrics offset is stored under. */
  contentKey?: string;
}

export type DownloadStatus = "downloading" | "done" | "error";

/** One download attempt, for the manager (widget + Downloads page). */
export interface DownloadItem {
  /** Unique per attempt (a chart can be re-downloaded). */
  id: string;
  /** Monotonic enqueue order — lets the snackbar count only downloads since it was last dismissed. */
  seq: number;
  chartId: string;
  title: string;
  subtitle: string;
  status: DownloadStatus;
}

interface DownloadContextValue {
  /** The host can download (desktop). Web is false → no download UI. */
  available: boolean;
  /** All download attempts this session, newest first (the Downloads page). */
  items: DownloadItem[];
  /** In-progress count — the whole enqueued batch, not just what's transferring right now (a bulk
   *  download enqueues every item upfront, so this shows e.g. "6", counting down as they finish). */
  active: number;
  /** Failed (uncleared) count. */
  failed: number;
  /** Completed-and-uncleared count. */
  done: number;
  /** Show the top-bar entry button while there's ANY un-cleared download history. Cleared on the
   *  Downloads page. */
  visible: boolean;
  /** Snackbar counts — scoped to downloads SINCE it was last dismissed, so re-opening it after a
   *  dismiss shows just the new batch (not the whole history, which the Downloads page still keeps). */
  snackbarActive: number;
  snackbarFailed: number;
  snackbarDone: number;
  /** Show the bottom snackbar — there are downloads since the last dismiss. */
  snackbarVisible: boolean;
  /** Hide the snackbar WITHOUT touching the history (the Downloads page keeps every row). A new
   *  download re-opens it, counting fresh. */
  dismissSnackbar: () => void;
  /** Download a chart into the local library. Never throws (feedback rides the manager / snackbar). */
  download: (song: DownloadSong, chart: DownloadChart) => Promise<void>;
  /** Bulk download (a setlist/album/artist) — enqueues every entry, runs them a few at a time, and
   *  re-scans once at the end. One up-front no-folder check. Never throws. */
  downloadMany: (
    entries: { song: DownloadSong; chart: DownloadChart }[],
  ) => Promise<void>;
  /** This chart has a download in flight. */
  isDownloading: (chartId: string) => boolean;
  /** Remove the successfully-completed rows. */
  clearSuccessful: () => void;
  /** Remove every settled row (done + error); in-flight rows stay. */
  clearAll: () => void;
}

const initial: DownloadContextValue = {
  available: false,
  items: [],
  active: 0,
  failed: 0,
  done: 0,
  visible: false,
  snackbarActive: 0,
  snackbarFailed: 0,
  snackbarDone: 0,
  snackbarVisible: false,
  dismissSnackbar: () => undefined,
  download: () => Promise.resolve(),
  downloadMany: () => Promise.resolve(),
  isDownloading: () => false,
  clearSuccessful: () => undefined,
  clearAll: () => undefined,
};
const DownloadContext = createContext<DownloadContextValue>(initial);

type Toast = { severity: "error"; message: string } | null;

/** How many charts a bulk download runs at once — enough to keep the pipe busy without hammering the
 *  CDN or the disk. */
const DOWNLOAD_CONCURRENCY = 3;

/**
 * Chart download + the manager store. Each `download` enqueues a {@link DownloadItem} and runs it
 * (resolving the default library folder + `.sng`/folder + naming template → `platform.downloadService`),
 * then re-scans the library on success so the "installed" badge lights up. The items drive the entry
 * button + the bottom status widget + the Downloads page. **Gated on the download capability** — web has
 * none, so `available` is false. (A no-target-folder guard uses a one-off snackbar, since there's no
 * item to attach it to.)
 */
export const DownloadProvider: FC<PropsWithChildren> = ({ children }) => {
  const { t } = useTranslation();
  const { downloadService } = usePlatform();
  const { settings } = useSettings();
  const { rescan } = useInstalledLibrary();
  const fetchLyrics = useFetchSongLyrics();
  const [items, setItems] = useState<DownloadItem[]>([]);
  const [toast, setToast] = useState<Toast>(null);
  // Snackbar counts only items enqueued AFTER this seq (bumped to the latest on dismiss). The full
  // `items` list is untouched, so the Downloads page still shows everything.
  const [dismissBaseline, setDismissBaseline] = useState(0);
  const seq = useRef(0);

  const setStatus = useCallback((id: string, status: DownloadStatus) => {
    setItems((list) => list.map((it) => (it.id === id ? { ...it, status } : it)));
  }, []);

  // The default library folder path, or a toast + null when none is set — the single up-front guard
  // shared by `download` and `downloadMany`.
  const resolveDest = useCallback((): string | null => {
    const dest = settings.libraryFolders.find((f) => f.isDefault);
    if (!dest) {
      setToast({ severity: "error", message: t("download.noFolder") });
      return null;
    }
    return dest.path;
  }, [settings.libraryFolders, t]);

  // Add a download row (status "downloading" upfront — so a whole bulk batch shows its real total
  // immediately instead of trickling in as workers reach each item). Returns the row id.
  const enqueue = useCallback((song: DownloadSong, chart: DownloadChart): string => {
    const s = (seq.current += 1);
    const id = `${chart.id}-${s}`;
    setItems((list) => [
      {
        id,
        seq: s,
        chartId: chart.id,
        title: song.name,
        subtitle: [song.artist, chart.authors[0]].filter(Boolean).join(" · "),
        status: "downloading",
      },
      ...list,
    ]);
    return id;
  }, []);

  // Synced lyrics (LRC) to inject into this chart, or null. Gated two ways: the setting is on, and the
  // chart has NO lyrics of its own (never clobber the charter's). LRCLIB covers ~41% of lyric-less
  // songs, so null is the ordinary case. A lyrics failure must NEVER fail the chart download — the
  // chart is the point, the lyrics are a bonus.
  const resolveLyrics = useCallback(
    async (song: DownloadSong): Promise<string | null> => {
      try {
        const lyrics = await fetchLyrics(song.id);
        if (!lyrics || lyrics.instrumental) return null;
        return lyrics.syncedLyrics;
      } catch {
        return null;
      }
    },
    [fetchLyrics],
  );

  // Run an already-enqueued row to completion (set done/error). No rescan (the caller batches it).
  // Returns true only on a FRESH download (not "already-exists"/error). Never throws.
  const runItem = useCallback(
    async (
      id: string,
      song: DownloadSong,
      chart: DownloadChart,
      destPath: string,
    ): Promise<boolean> => {
      if (!downloadService) return false;
      // Honour the `downloadVideos` setting: a chart with a video background has a second, much
      // larger with-video URL (the proxy supplies it — we never string-strip `_novideo` ourselves).
      // Falls back to the default when the setting is off or the chart has no video.
      const url =
        settings.downloadVideos && chart.videoDownloadUrl
          ? chart.videoDownloadUrl
          : chart.downloadUrl;
      const wantsLyrics = settings.downloadLyrics && !chart.flags?.hasLyrics;
      try {
        await downloadService.download({
          url,
          destFolder: destPath,
          name: resolveChartFolderName(settings.chartFolderName, {
            artist: song.artist,
            name: song.name,
            charter: chart.authors[0] ?? "",
          }),
          lyrics: wantsLyrics ? await resolveLyrics(song) : null,
          // LRC is timed to the COMMERCIAL recording; a chart's audio is a different rip, so the words
          // land seconds early without a nudge. A per-chart override wins over the global default.
          lyricsOffsetMs:
            (chart.contentKey ? settings.lyricsOffsets[chart.contentKey] : undefined) ??
            settings.lyricsOffsetMs,
        });
        setStatus(id, "done");
        return true;
      } catch (err) {
        // "already-exists" means you already have it → treat as done (no false failure), but nothing
        // fresh landed; everything else is a genuine error.
        const reason = err instanceof DownloadError ? err.reason : "unknown";
        setStatus(id, reason === "already-exists" ? "done" : "error");
        return false;
      }
    },
    [downloadService, settings, setStatus, resolveLyrics],
  );

  const download = useCallback(
    async (song: DownloadSong, chart: DownloadChart) => {
      if (!downloadService) return;
      const destPath = resolveDest();
      if (!destPath) return;
      const id = enqueue(song, chart);
      if (await runItem(id, song, chart, destPath)) rescan();
    },
    [downloadService, resolveDest, enqueue, runItem, rescan],
  );

  const downloadMany = useCallback(
    async (entries: { song: DownloadSong; chart: DownloadChart }[]) => {
      if (!downloadService || entries.length === 0) return;
      const destPath = resolveDest();
      if (!destPath) return;
      // Enqueue the WHOLE batch first so the count reflects the real total (e.g. "6"), then a fixed
      // pool of workers pulls off the shared cursor — caps concurrency at DOWNLOAD_CONCURRENCY.
      const queued = entries.map((e) => ({ ...e, id: enqueue(e.song, e.chart) }));
      let landed = false;
      let next = 0;
      const worker = async () => {
        while (next < queued.length) {
          const q = queued[next++];
          if (await runItem(q.id, q.song, q.chart, destPath)) landed = true;
        }
      };
      await Promise.all(
        Array.from({ length: Math.min(DOWNLOAD_CONCURRENCY, queued.length) }, worker),
      );
      if (landed) rescan();
    },
    [downloadService, resolveDest, enqueue, runItem, rescan],
  );

  const value = useMemo<DownloadContextValue>(() => {
    const active = items.filter((it) => it.status === "downloading").length;
    const failed = items.filter((it) => it.status === "error").length;
    const done = items.filter((it) => it.status === "done").length;
    // Snackbar view: only what's happened since it was last dismissed.
    const session = items.filter((it) => it.seq > dismissBaseline);
    return {
      available: Boolean(downloadService),
      items,
      active,
      failed,
      done,
      visible: items.length > 0,
      snackbarActive: session.filter((it) => it.status === "downloading").length,
      snackbarFailed: session.filter((it) => it.status === "error").length,
      snackbarDone: session.filter((it) => it.status === "done").length,
      snackbarVisible: session.length > 0,
      dismissSnackbar: () => setDismissBaseline(seq.current),
      download,
      downloadMany,
      isDownloading: (chartId) =>
        items.some((it) => it.chartId === chartId && it.status === "downloading"),
      clearSuccessful: () =>
        setItems((list) => list.filter((it) => it.status !== "done")),
      clearAll: () =>
        setItems((list) => list.filter((it) => it.status === "downloading")),
    };
  }, [downloadService, items, dismissBaseline, download, downloadMany]);

  return (
    <DownloadContext.Provider value={value}>
      {children}
      <Snackbar
        open={toast != null}
        autoHideDuration={5000}
        onClose={() => setToast(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        {toast ? (
          <Alert
            severity={toast.severity}
            variant="filled"
            onClose={() => setToast(null)}
          >
            {toast.message}
          </Alert>
        ) : undefined}
      </Snackbar>
    </DownloadContext.Provider>
  );
};

export const useDownload = (): DownloadContextValue => useContext(DownloadContext);
