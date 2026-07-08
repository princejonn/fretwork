import CloseIcon from "@mui/icons-material/Close";
import CloseFullscreenIcon from "@mui/icons-material/CloseFullscreen";
import OpenInFullIcon from "@mui/icons-material/OpenInFull";
import {
  Box,
  CircularProgress,
  IconButton,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import { useEffect, useState } from "react";
import { ChartPreviewPlayer, type ChartPreviewStatus } from "./ChartPreviewPlayer";

export interface ChartPlayerProps {
  /** The chart to render, or null while the chart id is still resolving (shows a spinner). */
  sngUrl?: string;
  instrument?: string;
  difficulty?: string;
  title?: string;
  subtitle?: string | null;
  /** Large centred modal vs the bottom-right corner mini. */
  mode: "modal" | "mini";
  /** Toggle modal ⟷ mini (pop up / pop down). Playback continues across the switch. */
  onToggleMode: () => void;
  onClose: () => void;
  /** Clicking the modal backdrop — pops down to the corner (non-destructive; playback continues). */
  onBackdropClick?: () => void;
  expandLabel?: string;
  collapseLabel?: string;
  closeLabel?: string;
  errorLabel?: string;
}

/**
 * The app-wide chart-preview overlay: one element that MORPHS between a large centred modal (~70% of
 * the screen, dimmed backdrop) and a small bottom-right corner player (~the MiniPlayer's width). The
 * `<ChartPreviewPlayer>` stays mounted across the mode switch, so **playback keeps going** when you
 * pop up/down. Presentational — the container binds it to the app-wide chart player. Mutually
 * exclusive with the audio MiniPlayer (enforced by the media-exclusivity coordinator).
 */
export const ChartPlayer = ({
  sngUrl,
  instrument,
  difficulty,
  title,
  subtitle,
  mode,
  onToggleMode,
  onClose,
  onBackdropClick,
  expandLabel,
  collapseLabel,
  closeLabel,
  errorLabel,
}: ChartPlayerProps) => {
  const isModal = mode === "modal";
  const [status, setStatus] = useState<ChartPreviewStatus>("idle");

  // The renderer only tracks WINDOW resize, not its container — so after a morph, nudge it to refit
  // the canvas to the new size.
  useEffect(() => {
    const id = requestAnimationFrame(() => window.dispatchEvent(new Event("resize")));
    return () => cancelAnimationFrame(id);
  }, [mode]);

  const busy = !sngUrl || status === "loading" || status === "idle";

  return (
    <>
      {isModal ? (
        <Box
          onClick={onBackdropClick}
          sx={{
            position: "fixed",
            inset: 0,
            bgcolor: "rgba(0,0,0,0.6)",
            zIndex: (theme) => theme.zIndex.modal,
          }}
        />
      ) : null}

      <Paper
        elevation={isModal ? 24 : 8}
        sx={{
          position: "fixed",
          zIndex: (theme) => theme.zIndex.modal + 1,
          overflow: "hidden",
          bgcolor: "#0b0b0e",
          color: "#f5f5f7",
          ...(isModal
            ? {
                top: "50%",
                left: "50%",
                transform: "translate(-50%, -50%)",
                width: "min(1100px, 92vw)",
                borderRadius: 2,
              }
            : {
                right: 16,
                bottom: 16,
                width: { xs: "calc(100vw - 32px)", sm: 380 },
                borderRadius: 2,
              }),
        }}
      >
        {/* Header: title (left) · pop up/down + close (right). */}
        <Stack
          direction="row"
          spacing={1}
          sx={{ alignItems: "center", px: 1.5, py: 1 }}
        >
          <Box sx={{ minWidth: 0, flexGrow: 1 }}>
            <Typography
              variant={isModal ? "subtitle1" : "subtitle2"}
              noWrap
              title={title}
              sx={{ fontWeight: 600 }}
            >
              {title ?? ""}
            </Typography>
            {subtitle ? (
              <Typography
                variant="body2"
                noWrap
                sx={{ opacity: 0.7 }}
              >
                {subtitle}
              </Typography>
            ) : null}
          </Box>
          <IconButton
            size="small"
            onClick={onToggleMode}
            aria-label={isModal ? collapseLabel : expandLabel}
            sx={{ color: "inherit", flexShrink: 0 }}
          >
            {isModal ? (
              <CloseFullscreenIcon fontSize="small" />
            ) : (
              <OpenInFullIcon fontSize="small" />
            )}
          </IconButton>
          <IconButton
            size="small"
            onClick={onClose}
            aria-label={closeLabel}
            sx={{ color: "inherit", flexShrink: 0 }}
          >
            <CloseIcon fontSize="small" />
          </IconButton>
        </Stack>

        {/* Player (16:9). Kept mounted across modal/mini so playback survives the morph. */}
        <Box sx={{ position: "relative", width: "100%", aspectRatio: "16 / 9" }}>
          {sngUrl && instrument && difficulty ? (
            <ChartPreviewPlayer
              sngUrl={sngUrl}
              instrument={instrument}
              difficulty={difficulty}
              onStatusChange={setStatus}
            />
          ) : null}

          {status === "error" ? (
            <Box
              sx={{
                position: "absolute",
                inset: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                p: 2,
                textAlign: "center",
              }}
            >
              <Typography variant="body2">{errorLabel ?? "Preview failed"}</Typography>
            </Box>
          ) : busy ? (
            <Box
              sx={{
                position: "absolute",
                inset: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <CircularProgress color="inherit" />
            </Box>
          ) : null}
        </Box>
      </Paper>
    </>
  );
};
