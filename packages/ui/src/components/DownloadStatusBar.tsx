import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import DownloadRoundedIcon from "@mui/icons-material/DownloadRounded";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutlineRounded";
import { Box, IconButton, LinearProgress, Paper, Stack, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";

export interface DownloadStatusBarProps {
  /** In-flight downloads. */
  active: number;
  /** Failed (uncleared) downloads. */
  failed: number;
  /** Completed (uncleared) downloads — keeps the widget up after a fast download so it's visible. */
  done: number;
  /** Open the Downloads page. */
  onOpen: () => void;
  /** Dismiss the widget (clears the settled history; in-flight downloads stay). */
  onClose: () => void;
}

/** A compact bottom-right status widget (MiniPlayer-style) shown while there's un-cleared download
 *  history: a counter (+ an indeterminate progress bar while active), click → the Downloads page, the
 *  corner ✕ dismisses it. Presentational — the container feeds it the counts + handlers. The
 *  MiniPlayer stacks ABOVE this (its `bottomOffset`) when both are shown. */
export const DownloadStatusBar = ({
  active,
  failed,
  done,
  onOpen,
  onClose,
}: DownloadStatusBarProps) => {
  const { t } = useTranslation();
  return (
    <Paper
      elevation={8}
      onClick={onOpen}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") onOpen();
      }}
      sx={{
        position: "fixed",
        right: 16,
        bottom: 16,
        zIndex: (theme) => theme.zIndex.snackbar,
        width: { xs: "calc(100vw - 32px)", sm: 360 },
        borderRadius: 2,
        overflow: "hidden",
        cursor: "pointer",
      }}
    >
      <Stack
        direction="row"
        spacing={1.25}
        sx={{ alignItems: "center", p: 1.25 }}
      >
        {active > 0 ? (
          <DownloadRoundedIcon color="primary" />
        ) : failed > 0 ? (
          <ErrorOutlineIcon color="error" />
        ) : (
          <CheckCircleRoundedIcon color="success" />
        )}
        <Box sx={{ minWidth: 0, flexGrow: 1 }}>
          <Typography
            variant="body2"
            noWrap
            sx={{ fontWeight: 600 }}
          >
            {active > 0
              ? t("download.activeCount", { count: active })
              : failed > 0
                ? t("download.failedCount", { count: failed })
                : t("download.doneCount", { count: done })}
          </Typography>
          {active > 0 && failed > 0 ? (
            <Typography
              variant="caption"
              color="error"
            >
              {t("download.failedCount", { count: failed })}
            </Typography>
          ) : null}
        </Box>
        <IconButton
          size="small"
          aria-label={t("download.dismiss")}
          // Stop the click bubbling to the Paper (which would open the Downloads page).
          onClick={(e) => {
            e.stopPropagation();
            onClose();
          }}
        >
          <CloseRoundedIcon fontSize="small" />
        </IconButton>
      </Stack>
      {active > 0 ? <LinearProgress /> : null}
    </Paper>
  );
};
