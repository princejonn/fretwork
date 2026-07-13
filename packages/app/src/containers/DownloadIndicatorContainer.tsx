import DownloadRoundedIcon from "@mui/icons-material/DownloadRounded";
import { Badge, IconButton } from "@mui/material";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate } from "react-router-dom";
import { useDownload } from "../download/DownloadProvider";

/** The top-bar downloads entry button — shown while there's any un-cleared download history (the
 *  store's `visible`), badged with the total. Toggles the Downloads page: opens it, and a second
 *  click goes back to where you were. */
export const DownloadIndicatorContainer = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const onDownloads = useLocation().pathname === "/downloads";
  const { visible, active, failed, done } = useDownload();
  if (!visible) return null;
  return (
    <IconButton
      aria-label={t("download.title")}
      onClick={() => (onDownloads ? navigate(-1) : navigate("/downloads"))}
    >
      <Badge
        badgeContent={active + failed + done}
        color={failed > 0 ? "error" : active > 0 ? "primary" : "success"}
      >
        <DownloadRoundedIcon />
      </Badge>
    </IconButton>
  );
};
