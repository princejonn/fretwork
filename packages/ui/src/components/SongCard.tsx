import DownloadDoneRoundedIcon from "@mui/icons-material/DownloadDoneRounded";
import MusicNoteIcon from "@mui/icons-material/MusicNote";
import {
  Box,
  ButtonBase,
  Card,
  Checkbox,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";
import type { MouseEvent } from "react";
import { DifficultyBadge } from "./DifficultyBadge";
import { InstrumentIcon, type HighlightKind } from "./InstrumentIcon";
import { PlayButton, type PlayButtonState } from "./PlayButton";

/** One instrument the user would get from the auto-picked chart (tiered like the chart table). */
export interface SongCardInstrument {
  key: string;
  iconUrl?: string | null;
  label: string;
  highlight?: HighlightKind;
}

export interface SongCardProps {
  title: string;
  subtitle?: string | null;
  /** Proxy-built square art URL; null → a music-note placeholder. */
  imageUrl?: string | null;
  /** Instruments the user would get if they download this song (the auto-picked chart's charted
   *  instruments) — a "here's what you get" preview. Tiered green/purple like the chart table. */
  instruments?: SongCardInstrument[];
  /** The auto-picked chart's difficulty tiers (config keys, aggregated across its instruments) —
   *  shown as a compact "EMHX" badge beside the instruments. */
  difficulty?: string[];
  /** Accessible label / tooltip for the difficulty badge (e.g. "Difficulties: Hard, Expert"). */
  difficultyLabel?: string;
  /** This song's playback state in the app-wide player (`idle` when it isn't the current track). */
  playState?: PlayButtonState;
  /** Playback position 0–100 (only meaningful while this song is playing). */
  progress?: number;
  /** Whether a preview exists — false hides the play control. */
  playable?: boolean;
  /** Open the song (navigate to its detail). Fired by the art background / title. */
  onOpen?: () => void;
  /** Play/pause this song's preview in the app-wide player. */
  onToggle?: () => void;
  playLabel?: string;
  pauseLabel?: string;
  /** Bulk-download selection: show a checkbox (unless the song is already in the library). */
  selectable?: boolean;
  selected?: boolean;
  onSelectChange?: (selected: boolean) => void;
  selectLabel?: string;
  /** The song is already in the user's library — shows a badge in place of the checkbox. */
  inLibrary?: boolean;
  inLibraryLabel?: string;
}

/** A horizontal song row: square album art (left) with a play/pause preview overlay, title + artist
 *  (middle), and a trailing slot — a bulk-download **checkbox**, or an **in-library** badge that
 *  replaces it once the song is owned. Presentational; the container binds player + selection state.
 *  Mirrors the community-setlist {@link CollageCard} layout. */
export const SongCard = ({
  title,
  subtitle,
  imageUrl,
  instruments,
  difficulty,
  difficultyLabel,
  playState = "idle",
  progress = 0,
  playable = false,
  onOpen,
  onToggle,
  playLabel,
  pauseLabel,
  selectable = false,
  selected = false,
  onSelectChange,
  selectLabel,
  inLibrary = false,
  inLibraryLabel,
}: SongCardProps) => {
  const active = playState !== "idle";
  return (
    <Card
      elevation={0}
      sx={{ bgcolor: "background.paper", height: "100%" }}
    >
      <Stack
        direction="row"
        spacing={1}
        sx={{ alignItems: "center", p: 1 }}
      >
        <Box
          onClick={onOpen}
          sx={{
            position: "relative",
            width: 64,
            height: 64,
            flexShrink: 0,
            borderRadius: 1,
            overflow: "hidden",
            cursor: onOpen ? "pointer" : "default",
            // Owned songs read as "already have it": dim the card, but the badge (below) stays bright.
            opacity: inLibrary ? 0.5 : 1,
            "&:hover .song-card-play": { opacity: 1 },
          }}
        >
          {imageUrl ? (
            <Box
              component="img"
              src={imageUrl}
              alt={title}
              sx={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
            />
          ) : (
            <Box
              sx={{
                width: "100%",
                height: "100%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                bgcolor: "action.hover",
                color: "text.disabled",
              }}
            >
              <MusicNoteIcon />
            </Box>
          )}
          {playable ? (
            <Box
              className="song-card-play"
              // Centre the control over the art; its click plays/pauses without opening the song.
              onClick={(e: MouseEvent) => e.stopPropagation()}
              sx={{
                position: "absolute",
                inset: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                bgcolor: "rgba(0,0,0,0.35)",
                opacity: active ? 1 : 0,
                transition: "opacity 120ms ease",
                "@media (hover: none)": { opacity: 1 },
              }}
            >
              <PlayButton
                state={playState}
                progress={progress}
                onToggle={() => onToggle?.()}
                size={34}
                label={playState === "playing" ? pauseLabel : playLabel}
              />
            </Box>
          ) : null}
        </Box>

        <ButtonBase
          onClick={onOpen}
          sx={{
            flexGrow: 1,
            minWidth: 0,
            justifyContent: "flex-start",
            textAlign: "left",
            px: 0.5,
            py: 0.5,
            borderRadius: 1,
            opacity: inLibrary ? 0.5 : 1,
          }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Typography
              variant="subtitle2"
              noWrap
              title={title}
              sx={{ fontWeight: 600 }}
            >
              {title}
            </Typography>
            {subtitle ? (
              <Typography
                variant="body2"
                color="text.secondary"
                noWrap
              >
                {subtitle}
              </Typography>
            ) : null}
            {(instruments && instruments.length > 0) ||
            (difficulty && difficulty.length > 0) ? (
              <Stack
                direction="row"
                spacing={0.25}
                sx={{ alignItems: "center", mt: 0.5, flexWrap: "wrap" }}
              >
                {(instruments ?? []).map((inst) => (
                  <InstrumentIcon
                    key={inst.key}
                    iconUrl={inst.iconUrl}
                    label={inst.label}
                    highlight={inst.highlight}
                    size={16}
                  />
                ))}
                {difficulty && difficulty.length > 0 ? (
                  <Box sx={{ pl: 0.5 }}>
                    <DifficultyBadge
                      difficulties={difficulty}
                      label={difficultyLabel}
                    />
                  </Box>
                ) : null}
              </Stack>
            ) : null}
          </Box>
        </ButtonBase>

        {inLibrary ? (
          <Tooltip title={inLibraryLabel ?? ""}>
            {/* 9px padding = the MUI Checkbox footprint, so the badge lines up with a checkbox in
                the same slot. Stays full-opacity while the rest of the card dims (the "you have it"
                signal). */}
            <Box
              sx={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                p: "9px",
                flexShrink: 0,
              }}
            >
              {/* The Tooltip wrapper carries the accessible name (its title) — don't label the icon
                  too or it duplicates. */}
              <DownloadDoneRoundedIcon color="success" />
            </Box>
          </Tooltip>
        ) : selectable ? (
          <Checkbox
            checked={selected}
            onChange={(e) => onSelectChange?.(e.target.checked)}
            slotProps={{ input: { "aria-label": selectLabel } }}
            sx={{ flexShrink: 0 }}
          />
        ) : null}
      </Stack>
    </Card>
  );
};
