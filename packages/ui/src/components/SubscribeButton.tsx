import WorkspacePremiumIcon from "@mui/icons-material/WorkspacePremiumRounded";
import { Button } from "@mui/material";
import { useTranslation } from "react-i18next";

export interface SubscribeButtonProps {
  onClick: () => void;
  /** `success` for the pinned/best pick, else `primary`. */
  color?: "primary" | "success";
  size?: "small" | "medium" | "large";
  fullWidth?: boolean;
}

/** Subscribe action — the web capability (once users exist, Phase 2). Context-agnostic: the caller
 *  binds it to a specific chart (chart table) or a song's best chart (song-detail header).
 *  Presentational. */
export const SubscribeButton = ({
  onClick,
  color = "primary",
  size = "small",
  fullWidth,
}: SubscribeButtonProps) => {
  const { t } = useTranslation();
  return (
    <Button
      variant="contained"
      color={color}
      size={size}
      fullWidth={fullWidth}
      startIcon={<WorkspacePremiumIcon />}
      onClick={onClick}
    >
      {t("song.subscribe", { defaultValue: "Subscribe" })}
    </Button>
  );
};
