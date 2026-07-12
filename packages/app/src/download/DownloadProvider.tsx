import { DownloadError } from "@fretwork/platform";
import { Alert, Snackbar } from "@mui/material";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type FC,
  type PropsWithChildren,
} from "react";
import { useTranslation } from "react-i18next";
import { useSettings } from "../hooks/use-settings";
import { useInstalledLibrary } from "../library/LibraryProvider";
import { usePlatform } from "../platform/platform-context";
import { resolveChartFolderName } from "../utils/resolve-chart-folder-name";

/** The song fields a download needs (title + artist for the naming template). */
export interface DownloadSong {
  name: string;
  artist: string;
}
/** The chart fields a download needs (the proxy url + the primary author for the template). */
export interface DownloadChart {
  id: string;
  downloadUrl: string;
  authors: string[];
}

interface DownloadContextValue {
  /** The host can download (desktop). Web is false → no download UI. */
  available: boolean;
  /** Download a chart into the local library (default folder + user prefs). Resolves when done; never
   *  throws (feedback is surfaced via the snackbar). */
  download: (song: DownloadSong, chart: DownloadChart) => Promise<void>;
  /** This chart's download is in flight. */
  isDownloading: (chartId: string) => boolean;
}

const DownloadContext = createContext<DownloadContextValue>({
  available: false,
  download: () => Promise.resolve(),
  isDownloading: () => false,
});

type Toast = { severity: "success" | "error"; message: string } | null;

/**
 * Chart download for the desktop app. Resolves the target (the default library folder + the user's
 * `.sng`/folder + naming-template prefs) and hands it to `platform.downloadService`, then re-scans the
 * library so the "installed" badge lights up. Feedback rides a single snackbar. **Gated on the download
 * capability** — web has none, so `available` is false and no button renders. Seeds the future
 * downloads-manager (which will grow this into a queue + progress store).
 */
export const DownloadProvider: FC<PropsWithChildren> = ({ children }) => {
  const { t } = useTranslation();
  const { downloadService } = usePlatform();
  const { settings } = useSettings();
  const { rescan } = useInstalledLibrary();
  const [inFlight, setInFlight] = useState<ReadonlySet<string>>(new Set());
  const [toast, setToast] = useState<Toast>(null);

  const download = useCallback(
    async (song: DownloadSong, chart: DownloadChart) => {
      if (!downloadService) return;
      const dest = settings.libraryFolders.find((f) => f.isDefault);
      if (!dest) {
        setToast({ severity: "error", message: t("download.noFolder") });
        return;
      }
      setInFlight((set) => new Set(set).add(chart.id));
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
        setToast({
          severity: "success",
          message: t("download.done", { name: song.name }),
        });
        rescan();
      } catch (err) {
        const reason = err instanceof DownloadError ? err.reason : "unknown";
        setToast({
          severity: "error",
          message:
            reason === "already-exists"
              ? t("download.alreadyExists")
              : t("download.failed"),
        });
      } finally {
        setInFlight((set) => {
          const next = new Set(set);
          next.delete(chart.id);
          return next;
        });
      }
    },
    [downloadService, settings, rescan, t],
  );

  const value = useMemo<DownloadContextValue>(
    () => ({
      available: Boolean(downloadService),
      download,
      isDownloading: (chartId) => inFlight.has(chartId),
    }),
    [downloadService, download, inFlight],
  );

  return (
    <DownloadContext.Provider value={value}>
      {children}
      <Snackbar
        open={toast != null}
        autoHideDuration={4000}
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
