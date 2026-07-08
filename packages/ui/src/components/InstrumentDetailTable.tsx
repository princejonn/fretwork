import SmartDisplayOutlinedIcon from "@mui/icons-material/SmartDisplayOutlined";
import { Box, IconButton, Typography } from "@mui/material";
import { Fragment } from "react";
import { DifficultyBadge } from "./DifficultyBadge";
import { InstrumentIcon } from "./InstrumentIcon";
import { IntensityMeter } from "./IntensityMeter";

// Instrument keys the chart-preview renderer can't draw a highway for → no per-instrument "view".
// Mirrors the proxy's UNPLAYABLE_INSTRUMENTS; kept local so `ui` stays contract-agnostic.
const NON_PREVIEWABLE = new Set(["vocals"]);

/** One instrument's per-instrument detail row: icon + label, its charted difficulty tiers, and its
 *  intensity. */
export interface InstrumentDetail {
  key: string;
  label: string;
  iconUrl?: string | null;
  /** Charted difficulty tiers for this instrument (config keys). */
  difficulties?: string[];
  /** enchor `diff_*` intensity (0–6, null = unknown). */
  rating?: number | null;
}

export interface InstrumentDetailTableProps {
  instruments: InstrumentDetail[];
  /** When provided, adds a per-instrument "view" button (opens the chart player for that instrument)
   *  — shown only for renderer-supported instruments. Omit it to render a plain detail table. */
  onView?: (instrument: string) => void;
  viewLabel?: string;
}

/** A compact aligned table — one row per instrument, columns: instrument · difficulty · intensity
 *  (· view). The shared body of the song-card and chart-table instrument popovers. Presentational. */
export const InstrumentDetailTable = ({
  instruments,
  onView,
  viewLabel,
}: InstrumentDetailTableProps) => (
  <Box
    sx={{
      display: "grid",
      gridTemplateColumns: onView ? "auto 1fr auto auto auto" : "auto 1fr auto auto",
      alignItems: "center",
      columnGap: 1.5,
      rowGap: 0.75,
      p: 1,
    }}
  >
    {instruments.map((inst) => (
      <Fragment key={inst.key}>
        <InstrumentIcon
          iconUrl={inst.iconUrl}
          label={inst.label}
          size={18}
        />
        <Typography
          variant="body2"
          noWrap
        >
          {inst.label}
        </Typography>
        {inst.difficulties && inst.difficulties.length > 0 ? (
          <DifficultyBadge difficulties={inst.difficulties} />
        ) : (
          <span />
        )}
        <IntensityMeter value={inst.rating ?? null} />
        {onView ? (
          NON_PREVIEWABLE.has(inst.key) ? (
            <span />
          ) : (
            <IconButton
              size="small"
              color="primary"
              onClick={() => onView(inst.key)}
              aria-label={viewLabel}
            >
              <SmartDisplayOutlinedIcon fontSize="small" />
            </IconButton>
          )
        ) : null}
      </Fragment>
    ))}
  </Box>
);
