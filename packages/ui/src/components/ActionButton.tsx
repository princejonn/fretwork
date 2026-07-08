import { Button, CircularProgress } from "@mui/material";
import type { ReactNode } from "react";

/** The palette colour that identifies an action — one colour per action across the app. */
export type ActionColor =
  "primary" | "secondary" | "success" | "warning" | "info" | "error";

export interface ActionButtonProps {
  icon: ReactNode;
  label: string;
  color: ActionColor;
  onClick: () => void;
  size?: "small" | "medium" | "large";
  fullWidth?: boolean;
  /** Swap the icon for a spinner + disable (e.g. a preview loading its clip). */
  loading?: boolean;
  disabled?: boolean;
}

/**
 * The shared song-action button — big, chunky, SOLID. Every song action (preview / view / download /
 * subscribe) renders one so they read as a family: identical shape, differing only by icon + label
 * and ONE colour per action. Presentational; the caller binds the click.
 */
export const ActionButton = ({
  icon,
  label,
  color,
  onClick,
  size = "large",
  fullWidth,
  loading,
  disabled,
}: ActionButtonProps) => (
  <Button
    variant="contained"
    color={color}
    size={size}
    fullWidth={fullWidth}
    disableElevation
    onClick={onClick}
    disabled={disabled || loading}
    startIcon={
      loading ? (
        <CircularProgress
          size={18}
          color="inherit"
        />
      ) : (
        icon
      )
    }
    sx={{
      fontWeight: 700,
      borderRadius: 2,
      ...(size === "large" && { px: 3, py: 1.25 }),
    }}
  >
    {label}
  </Button>
);
