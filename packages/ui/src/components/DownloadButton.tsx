import DownloadIcon from "@mui/icons-material/Download";
import { useTranslation } from "react-i18next";
import { ActionButton } from "./ActionButton";

export interface DownloadButtonProps {
  onClick: () => void;
  size?: "small" | "medium" | "large";
  fullWidth?: boolean;
}

/** Download action (Electron capability) — a member of the song-action button family (green).
 *  Context-agnostic: the caller binds it to a chart (chart table) or a song's best chart (header). */
export const DownloadButton = ({ onClick, size, fullWidth }: DownloadButtonProps) => {
  const { t } = useTranslation();
  return (
    <ActionButton
      icon={<DownloadIcon />}
      label={t("song.download")}
      color="success"
      onClick={onClick}
      size={size}
      fullWidth={fullWidth}
    />
  );
};
