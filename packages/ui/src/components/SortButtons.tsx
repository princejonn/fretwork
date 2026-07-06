import ArrowDownwardIcon from "@mui/icons-material/ArrowDownward";
import ArrowUpwardIcon from "@mui/icons-material/ArrowUpward";
import { Box, Button, Stack, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";

export interface SortOption {
  value: string;
  label: string;
}

/** One active sort key (structurally the contract's `SortTerm`; kept local so `ui` stays
 *  contract-agnostic). */
export interface SortValue {
  field: string;
  dir: "asc" | "desc";
}

export interface SortButtonsProps {
  options: SortOption[];
  /** Ordered active sort — first is most primary. */
  value: SortValue[];
  /** One click on a field: off → asc → desc → off, promoting it to most-primary. */
  onCycle: (field: string) => void;
  /** Overrides the translated "Sort by" label. */
  label?: string;
}

/**
 * A row of tri-state sort buttons for multi-column ordering. Each click cycles a field
 * off → ▲asc → ▼desc → off and (the owner's `onCycle`) promotes it to most-primary; a rank badge
 * (1·2·3…) shows the priority when more than one field is active. Presentational — the page owns the
 * ordered sort (kept in the URL) and supplies the options.
 */
export const SortButtons = ({ options, value, onCycle, label }: SortButtonsProps) => {
  const { t } = useTranslation();

  return (
    <Stack
      direction="row"
      spacing={1}
      sx={{ alignItems: "center", flexWrap: "wrap", gap: 1 }}
    >
      <Typography
        variant="body2"
        color="text.secondary"
      >
        {label ?? t("sort.by")}
      </Typography>
      {options.map((option) => {
        const index = value.findIndex((term) => term.field === option.value);
        const term = index >= 0 ? value[index] : undefined;
        const showRank = term && value.length > 1;

        return (
          <Button
            key={option.value}
            size="small"
            variant={term ? "contained" : "outlined"}
            onClick={() => onCycle(option.value)}
            aria-pressed={term ? true : undefined}
            startIcon={
              term ? (
                term.dir === "asc" ? (
                  <ArrowUpwardIcon fontSize="small" />
                ) : (
                  <ArrowDownwardIcon fontSize="small" />
                )
              ) : undefined
            }
            sx={{ textTransform: "none", borderRadius: 999 }}
          >
            {option.label}
            {showRank ? (
              <Box
                component="span"
                sx={{
                  ml: 0.75,
                  px: 0.75,
                  borderRadius: 1,
                  fontSize: 11,
                  lineHeight: "16px",
                  bgcolor: "rgba(255,255,255,0.25)",
                }}
              >
                {index + 1}
              </Box>
            ) : null}
          </Button>
        );
      })}
    </Stack>
  );
};
