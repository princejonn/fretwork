import DownloadIcon from "@mui/icons-material/Download";
import { useTranslation } from "react-i18next";
import { ActionButton } from "./ActionButton";

export interface BulkDownloadButtonProps {
  /** Songs that would actually download — already excludes ones in the library. 0 → a disabled
   *  "all in library" state. */
  count: number;
  /** Still enumerating the collection (count not final yet). */
  loading?: boolean;
  /** A bulk download is in progress. */
  downloading?: boolean;
  onDownload: () => void;
}

/**
 * Bulk-download action for a collection (setlist / album / artist) — a member of the song-action
 * button family (green). Shows how many songs it would fetch (excluding ones already installed):
 * "Download 12 songs". While the collection is still being counted it's a disabled "checking" state;
 * when nothing's left to fetch it's a disabled "all in library". Presentational — the page owns the
 * count + trigger.
 */
export const BulkDownloadButton = ({
  count,
  loading,
  downloading,
  onDownload,
}: BulkDownloadButtonProps) => {
  const { t } = useTranslation();

  if (loading) {
    return (
      <ActionButton
        icon={<DownloadIcon />}
        label={t("download.bulkChecking")}
        color="success"
        loading
        onClick={() => undefined}
      />
    );
  }

  const empty = count === 0;
  return (
    <ActionButton
      icon={<DownloadIcon />}
      label={empty ? t("download.bulkAllOwned") : t("download.bulk", { count })}
      color="success"
      loading={downloading}
      disabled={empty}
      onClick={onDownload}
    />
  );
};
