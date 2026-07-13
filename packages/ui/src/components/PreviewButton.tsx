import PauseIcon from "@mui/icons-material/Pause";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import { useTranslation } from "react-i18next";
import { ActionButton } from "./ActionButton";

export interface PreviewButtonProps {
  /** True while this song's preview is the active track and playing (shows Pause). */
  active?: boolean;
  /** True while the clip is loading (spinner). */
  loading?: boolean;
  onClick: () => void;
  size?: "small" | "medium" | "large";
  fullWidth?: boolean;
}

/** Preview action — plays/pauses the song's 30s preview through the app-wide player (the MiniPlayer
 *  shows now-playing + progress, so no ring is needed here). A member of the song-action button
 *  family (primary). Presentational — the caller owns the player state. */
export const PreviewButton = ({
  active,
  loading,
  onClick,
  size,
  fullWidth,
}: PreviewButtonProps) => {
  const { t } = useTranslation();
  return (
    <ActionButton
      icon={active ? <PauseIcon /> : <PlayArrowIcon />}
      label={active ? t("listen.pause") : t("listen.preview")}
      color="primary"
      onClick={onClick}
      size={size}
      fullWidth={fullWidth}
      loading={loading}
    />
  );
};
