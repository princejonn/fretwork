import DownloadIcon from "@mui/icons-material/Download";
import { Button } from "@mui/material";
import { useTranslation } from "react-i18next";

export interface DownloadButtonProps {
  onClick: () => void;
  /** `success` for the pinned/best pick, else `primary`. */
  color?: "primary" | "success";
  size?: "small" | "medium" | "large";
  fullWidth?: boolean;
}

/** Download action — the Electron capability. Context-agnostic: the caller binds it to a specific
 *  chart (chart table) or to a song's best chart (song-detail header). Presentational. */
export const DownloadButton = ({
  onClick,
  color = "primary",
  size = "small",
  fullWidth,
}: DownloadButtonProps) => {
  const { t } = useTranslation();
  return (
    <Button
      variant="contained"
      color={color}
      size={size}
      fullWidth={fullWidth}
      startIcon={<DownloadIcon />}
      onClick={onClick}
    >
      {t("song.download", { defaultValue: "Download" })}
    </Button>
  );
};
