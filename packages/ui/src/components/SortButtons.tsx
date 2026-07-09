import ArrowDownwardIcon from "@mui/icons-material/ArrowDownward";
import ArrowUpwardIcon from "@mui/icons-material/ArrowUpward";
import { Box, ToggleButton, ToggleButtonGroup } from "@mui/material";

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
  /** Ordered active sort — first is most primary. Empty means relevance (no field sort). */
  value: SortValue[];
  /** One click on a field: off → asc → desc → off, promoting it to most-primary. */
  onCycle: (field: string) => void;
  /** When set (with `onRelevance`), renders a leading directionless "Relevance" segment — active
   *  whenever no field sort is applied (`value` empty). Clicking it clears field sorts → relevance. */
  relevanceLabel?: string;
  onRelevance?: () => void;
}

// A reserved segment value for relevance — never a real sort field, so it can't collide with `options`.
const RELEVANCE_VALUE = "__relevance__";

/**
 * A segmented sort control (MUI `ToggleButtonGroup`) for multi-column ordering. Each click cycles a
 * field off → ▲asc → ▼desc → off and (the owner's `onCycle`) promotes it to most-primary; a rank
 * (1·2·3…) shows the priority when more than one field is active. An optional leading "Relevance"
 * segment (directionless) represents the no-field-sort state. Presentational — the page owns the
 * ordered sort (kept in the URL) and supplies the options.
 */
export const SortButtons = ({
  options,
  value,
  onCycle,
  relevanceLabel,
  onRelevance,
}: SortButtonsProps) => {
  const hasRelevance = Boolean(relevanceLabel && onRelevance);
  const relevanceActive = hasRelevance && value.length === 0;
  // The group's selected values: the relevance sentinel when no field sort, else the active fields.
  const activeValues = relevanceActive
    ? [RELEVANCE_VALUE]
    : value.map((term) => term.field);

  return (
    <ToggleButtonGroup
      size="small"
      value={activeValues}
      // Exactly one segment changes membership per click (MUI toggles the clicked value in/out of
      // `value`); find it and defer to the owner — relevance clears field sorts, a field cycles
      // asc↔desc or clears. The controlled `value` stays the single source of truth.
      onChange={(_, next: string[]) => {
        const before = new Set(activeValues);
        if (
          hasRelevance &&
          before.has(RELEVANCE_VALUE) !== next.includes(RELEVANCE_VALUE)
        ) {
          onRelevance?.();
          return;
        }
        const changed = options.find(
          (option) => before.has(option.value) !== next.includes(option.value),
        );
        if (changed) onCycle(changed.value);
      }}
      sx={{ flexWrap: "wrap" }}
    >
      {hasRelevance ? (
        <ToggleButton
          value={RELEVANCE_VALUE}
          sx={{ textTransform: "none", px: 1.5 }}
        >
          {relevanceLabel}
        </ToggleButton>
      ) : null}
      {options.map((option) => {
        const index = value.findIndex((term) => term.field === option.value);
        const term = index >= 0 ? value[index] : undefined;
        const showRank = term && value.length > 1;

        return (
          <ToggleButton
            key={option.value}
            value={option.value}
            sx={{ textTransform: "none", gap: 0.5, px: 1.5 }}
          >
            {term ? (
              term.dir === "asc" ? (
                <ArrowUpwardIcon fontSize="small" />
              ) : (
                <ArrowDownwardIcon fontSize="small" />
              )
            ) : null}
            {option.label}
            {showRank ? (
              <Box
                component="span"
                sx={{ ml: 0.5, fontSize: 11, opacity: 0.7 }}
              >
                {index + 1}
              </Box>
            ) : null}
          </ToggleButton>
        );
      })}
    </ToggleButtonGroup>
  );
};
