import CloseIcon from "@mui/icons-material/Close";
import MusicNoteIcon from "@mui/icons-material/MusicNote";
import PauseIcon from "@mui/icons-material/Pause";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import {
  Box,
  CircularProgress,
  IconButton,
  LinearProgress,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import { ProviderIcon } from "./ProviderIcon";
import type { PlayButtonState } from "./PlayButton";
import { providerMeta } from "./providers";

export interface MiniPlayerProps {
  title: string;
  subtitle?: string | null;
  imageUrl?: string | null;
  /** Provider the preview streams from — brands the background + supplies the icon. */
  provider?: string;
  playState: PlayButtonState;
  progress?: number;
  onToggle: () => void;
  onClose: () => void;
  playLabel?: string;
  pauseLabel?: string;
  closeLabel?: string;
  /** Extra px added to the bottom offset, so the MiniPlayer stacks ABOVE the download status widget
   *  when both are shown. */
  bottomOffset?: number;
}

/** The persistent now-playing bar, pinned bottom-right, that outlives route changes. Horizontal,
 *  left→right: album art · play/pause · title/artist · provider glyph · dismiss ✕. A progress bar
 *  runs along the bottom, and the card is tinted with the provider's brand colour. Presentational —
 *  the container binds it to the app-wide player. */
export const MiniPlayer = ({
  title,
  subtitle,
  imageUrl,
  provider,
  playState,
  progress = 0,
  onToggle,
  onClose,
  playLabel,
  pauseLabel,
  closeLabel,
  bottomOffset = 0,
}: MiniPlayerProps) => {
  const meta = providerMeta(provider ?? "");
  return (
    <Paper
      elevation={8}
      sx={{
        position: "fixed",
        right: 16,
        bottom: 16 + bottomOffset,
        zIndex: (theme) => theme.zIndex.snackbar,
        width: { xs: "calc(100vw - 32px)", sm: 360 },
        borderRadius: 2,
        overflow: "hidden",
        bgcolor: meta.color,
        color: meta.onColor,
      }}
    >
      <Stack
        direction="row"
        spacing={1}
        sx={{ alignItems: "center", p: 1, pb: 1.25 }}
      >
        {imageUrl ? (
          <Box
            component="img"
            src={imageUrl}
            alt={title}
            sx={{
              width: 48,
              height: 48,
              borderRadius: 1,
              objectFit: "cover",
              flexShrink: 0,
            }}
          />
        ) : (
          <Box
            sx={{
              width: 48,
              height: 48,
              borderRadius: 1,
              flexShrink: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              bgcolor: "rgba(0,0,0,0.2)",
            }}
          >
            <MusicNoteIcon />
          </Box>
        )}

        <IconButton
          onClick={onToggle}
          aria-label={playState === "playing" ? pauseLabel : playLabel}
          sx={{ color: meta.onColor, flexShrink: 0 }}
        >
          {playState === "loading" ? (
            <CircularProgress
              size={24}
              sx={{ color: meta.onColor }}
            />
          ) : playState === "playing" ? (
            <PauseIcon />
          ) : (
            <PlayArrowIcon />
          )}
        </IconButton>

        <Box sx={{ minWidth: 0, flexGrow: 1 }}>
          <Typography
            variant="subtitle2"
            noWrap
            title={title}
          >
            {title}
          </Typography>
          {subtitle ? (
            <Typography
              variant="body2"
              noWrap
              sx={{ opacity: 0.8 }}
            >
              {subtitle}
            </Typography>
          ) : null}
        </Box>

        <Box sx={{ display: "flex", flexShrink: 0, opacity: 0.9 }}>
          <ProviderIcon
            provider={provider ?? ""}
            size={18}
          />
        </Box>

        <IconButton
          onClick={onClose}
          aria-label={closeLabel}
          size="small"
          sx={{ color: meta.onColor, flexShrink: 0 }}
        >
          <CloseIcon fontSize="small" />
        </IconButton>
      </Stack>

      <LinearProgress
        variant={playState === "loading" ? "indeterminate" : "determinate"}
        value={progress}
        sx={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: 3,
          bgcolor: "rgba(0,0,0,0.25)",
          "& .MuiLinearProgress-bar": { bgcolor: meta.onColor },
        }}
      />
    </Paper>
  );
};
