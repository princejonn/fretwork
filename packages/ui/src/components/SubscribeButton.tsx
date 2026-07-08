import WorkspacePremiumIcon from "@mui/icons-material/WorkspacePremiumRounded";
import { useTranslation } from "react-i18next";
import { ActionButton } from "./ActionButton";

export interface SubscribeButtonProps {
  onClick: () => void;
  size?: "small" | "medium" | "large";
  fullWidth?: boolean;
}

/** Subscribe action — the web capability (Phase 2). A member of the song-action button family
 *  (amber). Context-agnostic: bound to a chart (chart table) or a song's best chart (header). */
export const SubscribeButton = ({ onClick, size, fullWidth }: SubscribeButtonProps) => {
  const { t } = useTranslation();
  return (
    <ActionButton
      icon={<WorkspacePremiumIcon />}
      label={t("song.subscribe")}
      color="warning"
      onClick={onClick}
      size={size}
      fullWidth={fullWidth}
    />
  );
};
