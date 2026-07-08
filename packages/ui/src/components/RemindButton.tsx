import AddAlertOutlinedIcon from "@mui/icons-material/AddAlertOutlined";
import { useTranslation } from "react-i18next";
import { ActionButton } from "./ActionButton";

export interface RemindButtonProps {
  onClick: () => void;
  size?: "small" | "medium" | "large";
  fullWidth?: boolean;
  disabled?: boolean;
}

/** Remind action — "play this next" (a personal reminder/queue the user builds while out and about).
 *  A member of the song-action button family (secondary). Presentational; the caller binds it — the
 *  feature itself is still to come. */
export const RemindButton = ({
  onClick,
  size,
  fullWidth,
  disabled,
}: RemindButtonProps) => {
  const { t } = useTranslation();
  return (
    <ActionButton
      icon={<AddAlertOutlinedIcon />}
      label={t("song.remind")}
      color="secondary"
      onClick={onClick}
      size={size}
      fullWidth={fullWidth}
      disabled={disabled}
    />
  );
};
