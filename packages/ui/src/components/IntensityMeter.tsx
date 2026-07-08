import { Box, Stack, Tooltip } from "@mui/material";

export interface IntensityMeterProps {
  /** enchor `diff_*` intensity (0–6), or null when unknown ("?"). */
  value: number | null;
  /** Number of pips = max intensity. Default 6. */
  max?: number;
  /** Accessible name + hover tooltip (e.g. "Intensity 4 / 6"). */
  label?: string;
}

/** A compact dot meter for a chart instrument's intensity (enchor `diff_*`, 0–6). Filled pips = the
 *  rating; an unknown rating shows "?". Presentational. */
export const IntensityMeter = ({ value, max = 6, label }: IntensityMeterProps) => {
  const content =
    value == null ? (
      <Box
        component="span"
        sx={{ fontFamily: "monospace", fontSize: 12, color: "text.disabled" }}
      >
        ?
      </Box>
    ) : (
      <Stack
        direction="row"
        spacing={0.25}
        sx={{ alignItems: "center" }}
      >
        {Array.from({ length: max }, (_, i) => (
          <Box
            key={i}
            sx={{
              width: 6,
              height: 6,
              borderRadius: "50%",
              bgcolor: i < value ? "primary.main" : "action.disabledBackground",
            }}
          />
        ))}
      </Stack>
    );
  return (
    <Tooltip title={label ?? ""}>
      <Box
        component="span"
        sx={{ display: "inline-flex", alignItems: "center" }}
      >
        {content}
      </Box>
    </Tooltip>
  );
};
