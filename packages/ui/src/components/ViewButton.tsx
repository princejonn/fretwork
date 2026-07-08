import SmartDisplayOutlinedIcon from "@mui/icons-material/SmartDisplayOutlined";
import { useTranslation } from "react-i18next";
import { ActionButton } from "./ActionButton";

export interface ViewButtonProps {
  onClick: () => void;
  size?: "small" | "medium" | "large";
  fullWidth?: boolean;
  disabled?: boolean;
}

/** View action — opens the chart-preview player. A member of the song-action button family (blue).
 *  Context-agnostic: bound to a specific chart (chart table) or the song's pinned chart (header). */
export const ViewButton = ({ onClick, size, fullWidth, disabled }: ViewButtonProps) => {
  const { t } = useTranslation();
  return (
    <ActionButton
      icon={<SmartDisplayOutlinedIcon />}
      label={t("player.view")}
      color="info"
      onClick={onClick}
      size={size}
      fullWidth={fullWidth}
      disabled={disabled}
    />
  );
};
