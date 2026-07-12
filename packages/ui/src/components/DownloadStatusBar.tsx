import DownloadRoundedIcon from "@mui/icons-material/DownloadRounded";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutlineRounded";
import { Box, LinearProgress, Paper, Stack, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";

export interface DownloadStatusBarProps {
  /** In-flight downloads. */
  active: number;
  /** Failed (uncleared) downloads. */
  failed: number;
  /** Open the Downloads page. */
  onOpen: () => void;
}

/** A compact bottom-right status widget (MiniPlayer-style) shown while downloads are in flight or have
 *  failed: a counter + an indeterminate progress bar while active, click → the Downloads page.
 *  Presentational — the container feeds it the counts + navigation. The MiniPlayer stacks ABOVE this
 *  (its `bottomOffset`) when both are shown. */
export const DownloadStatusBar = ({ active, failed, onOpen }: DownloadStatusBarProps) => {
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
        ) : (
          <ErrorOutlineIcon color="error" />
        )}
        <Box sx={{ minWidth: 0, flexGrow: 1 }}>
          <Typography
            variant="body2"
            noWrap
            sx={{ fontWeight: 600 }}
          >
            {active > 0
              ? t("download.activeCount", { count: active })
              : t("download.failedCount", { count: failed })}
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
      </Stack>
      {active > 0 ? <LinearProgress /> : null}
    </Paper>
  );
};
