import { Box, Typography } from "@mui/material";
import { Fragment } from "react";
import { DifficultyBadge } from "./DifficultyBadge";
import { InstrumentIcon } from "./InstrumentIcon";
import { IntensityMeter } from "./IntensityMeter";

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
}

/** A compact aligned table — one row per instrument, columns: instrument · difficulty · intensity.
 *  The shared body of the song-card and chart-table instrument popovers. Presentational. */
export const InstrumentDetailTable = ({ instruments }: InstrumentDetailTableProps) => (
  <Box
    sx={{
      display: "grid",
      gridTemplateColumns: "auto 1fr auto auto",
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
      </Fragment>
    ))}
  </Box>
);
