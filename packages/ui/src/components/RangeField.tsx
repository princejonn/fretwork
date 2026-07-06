import { Box, Stack, TextField, Typography } from "@mui/material";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

export interface RangeFieldProps {
  label: string;
  /** Inclusive min (null = open). */
  min: number | null;
  /** Inclusive max (null = open). */
  max: number | null;
  /** Committed on blur (both ends), so typing digits doesn't refetch each keystroke. */
  onChange: (min: number | null, max: number | null) => void;
  step?: number;
  /** Placeholders for the two inputs (default translated "Min"/"Max"). */
  minPlaceholder?: string;
  maxPlaceholder?: string;
}

const toNumber = (raw: string): number | null => {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
};

/** A numeric min–max range facet (length, year, NPS…). Commits on blur. Presentational — the page
 *  maps it to a `{min,max}` range on the request and keeps it in the URL. */
export const RangeField = ({
  label,
  min,
  max,
  onChange,
  step,
  minPlaceholder,
  maxPlaceholder,
}: RangeFieldProps) => {
  const { t } = useTranslation();
  const [lo, setLo] = useState(min?.toString() ?? "");
  const [hi, setHi] = useState(max?.toString() ?? "");

  useEffect(() => setLo(min?.toString() ?? ""), [min]);
  useEffect(() => setHi(max?.toString() ?? ""), [max]);

  const commit = () => onChange(toNumber(lo), toNumber(hi));

  return (
    <Box>
      <Typography
        variant="caption"
        color="text.secondary"
        sx={{ display: "block", mb: 0.5 }}
      >
        {label}
      </Typography>
      <Stack
        direction="row"
        spacing={1}
        sx={{ alignItems: "center" }}
      >
        <TextField
          size="small"
          type="number"
          value={lo}
          onChange={(event) => setLo(event.target.value)}
          onBlur={commit}
          placeholder={minPlaceholder ?? t("filter.min")}
          slotProps={{ htmlInput: { step, "aria-label": `${label} ${t("filter.min")}` } }}
          sx={{ width: 96 }}
        />
        <Typography color="text.secondary">–</Typography>
        <TextField
          size="small"
          type="number"
          value={hi}
          onChange={(event) => setHi(event.target.value)}
          onBlur={commit}
          placeholder={maxPlaceholder ?? t("filter.max")}
          slotProps={{ htmlInput: { step, "aria-label": `${label} ${t("filter.max")}` } }}
          sx={{ width: 96 }}
        />
      </Stack>
    </Box>
  );
};
