import PauseIcon from "@mui/icons-material/Pause";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import { Box, CircularProgress, IconButton, Tooltip } from "@mui/material";

export type PlayButtonState = "idle" | "loading" | "playing";

export interface PlayButtonProps {
  state: PlayButtonState;
  /** Playback position 0–100, drawn as a ring while playing. */
  progress?: number;
  onToggle: () => void;
  size?: number;
  /** Accessible label (play/pause). */
  label?: string;
}

/** A round play/pause button with a ring around its edge: an indeterminate spinner while `loading`,
 *  a determinate progress ring while `playing`. Pure/presentational — the owner drives the state. */
export const PlayButton = ({
  state,
  progress = 0,
  onToggle,
  size = 56,
  label,
}: PlayButtonProps) => {
  const ring = size + 8;
  return (
    <Box
      sx={{
        position: "relative",
        display: "inline-flex",
        width: ring,
        height: ring,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {state === "loading" ? (
        <CircularProgress
          size={ring}
          thickness={2.5}
          sx={{ position: "absolute", color: "primary.main" }}
        />
      ) : state === "playing" ? (
        <CircularProgress
          variant="determinate"
          value={progress}
          size={ring}
          thickness={2.5}
          sx={{ position: "absolute", color: "primary.main" }}
        />
      ) : null}
      <Tooltip title={label ?? ""}>
        <IconButton
          onClick={onToggle}
          aria-label={label}
          sx={{
            width: size,
            height: size,
            bgcolor: "primary.main",
            color: "primary.contrastText",
            "&:hover": { bgcolor: "primary.dark" },
          }}
        >
          {state === "playing" ? <PauseIcon /> : <PlayArrowIcon />}
        </IconButton>
      </Tooltip>
    </Box>
  );
};
