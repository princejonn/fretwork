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
  name: string;
  artist: string;
}
/** The chart fields a download needs (the proxy url + the primary author). */
export interface DownloadChart {
  id: string;
  downloadUrl: string;
  authors: string[];
}

export type DownloadStatus = "downloading" | "done" | "error";

/** One download attempt, for the manager (widget + Downloads page). */
export interface DownloadItem {
  /** Unique per attempt (a chart can be re-downloaded). */
  id: string;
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
  /** In-flight count. */
  active: number;
  /** Failed (uncleared) count. */
  failed: number;
  /** Show the entry button + status widget: while anything is downloading OR failed-and-uncleared. */
  visible: boolean;
  /** Download a chart into the local library. Never throws (feedback rides the manager / snackbar). */
  download: (song: DownloadSong, chart: DownloadChart) => Promise<void>;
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
  visible: false,
  download: () => Promise.resolve(),
  isDownloading: () => false,
  clearSuccessful: () => undefined,
  clearAll: () => undefined,
};
const DownloadContext = createContext<DownloadContextValue>(initial);

type Toast = { severity: "error"; message: string } | null;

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
  const [items, setItems] = useState<DownloadItem[]>([]);
  const [toast, setToast] = useState<Toast>(null);
  const seq = useRef(0);

  const setStatus = useCallback((id: string, status: DownloadStatus) => {
    setItems((list) => list.map((it) => (it.id === id ? { ...it, status } : it)));
  }, []);

  const download = useCallback(
    async (song: DownloadSong, chart: DownloadChart) => {
      if (!downloadService) return;
      const dest = settings.libraryFolders.find((f) => f.isDefault);
      if (!dest) {
        setToast({ severity: "error", message: t("download.noFolder") });
        return;
      }
      const id = `${chart.id}-${(seq.current += 1)}`;
      setItems((list) => [
        {
          id,
          chartId: chart.id,
          title: song.name,
          subtitle: [song.artist, chart.authors[0]].filter(Boolean).join(" · "),
          status: "downloading",
        },
        ...list,
      ]);
      try {
        await downloadService.download({
          url: chart.downloadUrl,
          destFolder: dest.path,
          name: resolveChartFolderName(settings.chartFolderName, {
            artist: song.artist,
            name: song.name,
            charter: chart.authors[0] ?? "",
          }),
          isSng: settings.isSng,
        });
        setStatus(id, "done");
        rescan();
      } catch (err) {
        // "already-exists" means you already have it → treat as done (no false failure); everything
        // else is a genuine error.
        const reason = err instanceof DownloadError ? err.reason : "unknown";
        setStatus(id, reason === "already-exists" ? "done" : "error");
      }
    },
    [downloadService, settings, rescan, setStatus, t],
  );

  const value = useMemo<DownloadContextValue>(() => {
    const active = items.filter((it) => it.status === "downloading").length;
    const failed = items.filter((it) => it.status === "error").length;
    return {
      available: Boolean(downloadService),
      items,
      active,
      failed,
      visible: active > 0 || failed > 0,
      download,
      isDownloading: (chartId) =>
        items.some((it) => it.chartId === chartId && it.status === "downloading"),
      clearSuccessful: () =>
        setItems((list) => list.filter((it) => it.status !== "done")),
      clearAll: () =>
        setItems((list) => list.filter((it) => it.status === "downloading")),
    };
  }, [downloadService, items, download]);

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
