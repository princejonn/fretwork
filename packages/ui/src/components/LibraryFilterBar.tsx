import { Box, ToggleButton, ToggleButtonGroup } from "@mui/material";
import { type FC } from "react";
import { useTranslation } from "react-i18next";

/** The three negative filters over an installed library — each narrows to charts that FAIL a
 *  slice of the user's download preferences. `null` is the "All" reset (no filter). */
export type LibraryFilter = "required" | "preferred" | "authors";

export interface LibraryFilterBarProps {
  /** The active negative filter, or `null` for "All" (show everything). */
  active: LibraryFilter | null;
  /** How many rows each filter would show — rendered as the segment's count. */
  counts: Record<LibraryFilter, number>;
  /** Fired with the picked filter, or `null` when "All" is picked or the active segment is toggled off. */
  onChange: (filter: LibraryFilter | null) => void;
}

// Stable order of the filter segments (after the leading "All").
const FILTERS: LibraryFilter[] = ["required", "preferred", "authors"];

// A reserved value for the "All" reset — never a real filter, so it can't collide with `FILTERS`.
const ALL_VALUE = "__all__";

/**
 * The Library page's negative-filter bar: a segmented `ToggleButtonGroup` (mirroring `SortButtons`)
 * with a leading "All" reset plus one exclusive segment per filter, each showing its label and count.
 * Selecting a segment fires `onChange(filter)`; selecting "All", or deselecting the active segment,
 * fires `onChange(null)`. A zero-count segment renders but is disabled — there is nothing to show.
 * Presentational only: the parent owns which rows display.
 */
export const LibraryFilterBar: FC<LibraryFilterBarProps> = ({
  active,
  counts,
  onChange,
}) => {
  const { t } = useTranslation();

  return (
    <Box sx={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 0.5 }}>
      <ToggleButtonGroup
        exclusive
        size="small"
        value={active ?? ALL_VALUE}
        onChange={(_, next: string | null) => {
          // Exclusive mode passes the picked value, or `null` when the active segment is clicked
          // again — both the "All" segment and a re-click resolve to "no filter".
          onChange(next === null || next === ALL_VALUE ? null : (next as LibraryFilter));
        }}
        sx={{ flexWrap: "wrap" }}
      >
        <ToggleButton
          value={ALL_VALUE}
          sx={{ textTransform: "none", px: 1.5 }}
        >
          {t("library.filters.all")}
        </ToggleButton>
        {FILTERS.map((filter) => {
          const count = counts[filter];

          return (
            <ToggleButton
              key={filter}
              value={filter}
              disabled={count === 0}
              sx={{ textTransform: "none", px: 1.5 }}
            >
              {`${t(`library.filters.${filter}`)} · ${count}`}
            </ToggleButton>
          );
        })}
      </ToggleButtonGroup>
    </Box>
  );
};
