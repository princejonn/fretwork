import DownloadRoundedIcon from "@mui/icons-material/DownloadRounded";
import { Badge, IconButton } from "@mui/material";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { useDownload } from "../download/DownloadProvider";

/** The top-bar downloads entry button — shown only while downloads are in flight or failed (the store's
 *  `visible`), badged with the count, linking to the Downloads page. */
export const DownloadIndicatorContainer = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { visible, active, failed } = useDownload();
  if (!visible) return null;
  return (
    <IconButton
      aria-label={t("download.title")}
      onClick={() => navigate("/downloads")}
    >
      <Badge
        badgeContent={active + failed}
        color={failed > 0 ? "error" : "primary"}
      >
        <DownloadRoundedIcon />
      </Badge>
    </IconButton>
  );
};
