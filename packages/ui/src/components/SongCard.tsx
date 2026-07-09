import DownloadDoneRoundedIcon from "@mui/icons-material/DownloadDoneRounded";
import MusicNoteIcon from "@mui/icons-material/MusicNote";
import {
  Box,
  ButtonBase,
  Card,
  Checkbox,
  Popover,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";
import { useState, type MouseEvent } from "react";
import { authorFontFamily } from "../theme/theme";
import { DifficultyBadge } from "./DifficultyBadge";
import { InstrumentDetailTable } from "./InstrumentDetailTable";
import { InstrumentIcon, type HighlightKind } from "./InstrumentIcon";
import { PlayButton, type PlayButtonState } from "./PlayButton";

/** One instrument the user would get from the auto-picked chart (tiered like the chart table). */
export interface SongCardInstrument {
  key: string;
  iconUrl?: string | null;
  label: string;
  highlight?: HighlightKind;
  /** Charted difficulty tiers for THIS instrument (config keys) — the per-instrument breakdown in
   *  the intensity popover. */
  difficulties?: string[];
  /** enchor `diff_*` intensity for this instrument (0–6, null = unknown) — the popover pip meter. */
  rating?: number | null;
}

/** The auto-picked chart's author credit for the card's featured-author line. */
export interface SongCardAuthor {
  /** Primary author (position 0) of the picked chart — the displayed name (clipped if long). */
  name: string;
  /** Every credited author of that chart, primary first — shown unclipped in the popover. */
  authors: string[];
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
  /** Accessible label for the instruments row, which opens the per-instrument intensity popover. */
  instrumentsLabel?: string;
  /** The auto-picked chart's author, shown as a featured accent line (Limelight, soft EMHX gray) to
   *  the right of the difficulty badge. Undefined → no author line. */
  author?: SongCardAuthor;
  /** Accessible label for the author line (e.g. "Chart by Neversoft") — opens the author popover. */
  authorLabel?: string;
  /** Header for the author popover (e.g. "Chart by"), above the full credited-author list. */
  authorByLabel?: string;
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
  instrumentsLabel,
  author,
  authorLabel,
  authorByLabel,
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
  const [instrumentsAnchor, setInstrumentsAnchor] = useState<HTMLElement | null>(null);
  const [authorAnchor, setAuthorAnchor] = useState<HTMLElement | null>(null);
  const hasInstruments = Boolean(instruments && instruments.length > 0);
  const hasDifficulty = Boolean(difficulty && difficulty.length > 0);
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

        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
          <ButtonBase
            onClick={onOpen}
            sx={{
              display: "block",
              width: "100%",
              textAlign: "left",
              px: 0.5,
              py: 0.5,
              borderRadius: 1,
              opacity: inLibrary ? 0.5 : 1,
            }}
          >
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
          </ButtonBase>

          {/* Instruments + difficulty, then the featured author to their RIGHT — separate controls
              (not nested in the open-song button), each opening its own popover: the instruments
              (per-instrument difficulty + intensity) and the author (Limelight accent → its full
              credit). A minimum height is RESERVED on every card (even when empty) so a card with no
              chart doesn't collapse; content wraps rather than clip. */}
          <Box
            sx={{
              minHeight: 24,
              mt: 0.25,
              mx: 0.5,
              display: "flex",
              alignItems: "center",
              gap: 0.5,
              flexWrap: "wrap",
            }}
          >
            {hasInstruments ? (
              <ButtonBase
                onClick={(e: MouseEvent<HTMLElement>) =>
                  setInstrumentsAnchor(e.currentTarget)
                }
                aria-label={instrumentsLabel}
                sx={{
                  display: "flex",
                  gap: 0.25,
                  alignItems: "center",
                  flexWrap: "wrap",
                  justifyContent: "flex-start",
                  maxWidth: "100%",
                  px: 0.25,
                  borderRadius: 1,
                  opacity: inLibrary ? 0.5 : 1,
                }}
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
                {hasDifficulty ? (
                  <Box sx={{ pl: 0.5, flexShrink: 0 }}>
                    <DifficultyBadge
                      difficulties={difficulty ?? []}
                      label={difficultyLabel}
                    />
                  </Box>
                ) : null}
              </ButtonBase>
            ) : hasDifficulty ? (
              <Box sx={{ opacity: inLibrary ? 0.5 : 1 }}>
                <DifficultyBadge
                  difficulties={difficulty ?? []}
                  label={difficultyLabel}
                />
              </Box>
            ) : null}
            {/* Featured author — to the RIGHT of the instruments + difficulty. */}
            {author ? (
              <ButtonBase
                onClick={(e: MouseEvent<HTMLElement>) => setAuthorAnchor(e.currentTarget)}
                aria-label={authorLabel}
                sx={{
                  maxWidth: "100%",
                  px: 0.25,
                  borderRadius: 1,
                  opacity: inLibrary ? 0.5 : 1,
                }}
              >
                <Box
                  component="span"
                  sx={{
                    fontFamily: authorFontFamily,
                    fontSize: 13,
                    lineHeight: "18px",
                    letterSpacing: "0.02em",
                    // Always the soft EMHX gray — never the green/purple highlight colours.
                    color: "text.secondary",
                    maxWidth: "100%",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {author.name}
                </Box>
              </ButtonBase>
            ) : null}
          </Box>
        </Box>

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

      {/* Per-instrument breakdown: instrument · difficulty · intensity, in an aligned little table. */}
      <Popover
        open={Boolean(instrumentsAnchor)}
        anchorEl={instrumentsAnchor}
        onClose={() => setInstrumentsAnchor(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
        transformOrigin={{ vertical: "top", horizontal: "left" }}
      >
        <InstrumentDetailTable instruments={instruments ?? []} />
      </Popover>

      {/* Featured author: a "<label>" header + the full credited-author list in the same accent font
          as the card, unclipped (word-wraps) — so a name clipped on the card is readable here. */}
      <Popover
        open={Boolean(authorAnchor)}
        anchorEl={authorAnchor}
        onClose={() => setAuthorAnchor(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
        transformOrigin={{ vertical: "top", horizontal: "left" }}
      >
        <Box sx={{ p: 1.5, maxWidth: 260 }}>
          {authorByLabel ? (
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ display: "block", mb: 0.5 }}
            >
              {authorByLabel}
            </Typography>
          ) : null}
          <Stack spacing={0.5}>
            {(author?.authors ?? []).map((name, i) => (
              <Typography
                key={`${name}-${i}`}
                sx={{
                  fontFamily: authorFontFamily,
                  fontSize: 15,
                  lineHeight: 1.4,
                  letterSpacing: "0.02em",
                  // Primary author reads clearest; the rest of the credit dims to the EMHX gray.
                  color: i === 0 ? "text.primary" : "text.secondary",
                  wordBreak: "break-word",
                }}
              >
                {name}
              </Typography>
            ))}
          </Stack>
        </Box>
      </Popover>
    </Card>
  );
};
