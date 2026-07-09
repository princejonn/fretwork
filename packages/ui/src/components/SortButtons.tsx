import ArrowDownwardIcon from "@mui/icons-material/ArrowDownward";
import ArrowUpwardIcon from "@mui/icons-material/ArrowUpward";
import CloseIcon from "@mui/icons-material/Close";
import {
  Box,
  FormControl,
  IconButton,
  InputLabel,
  MenuItem,
  Select,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  useMediaQuery,
  useTheme,
} from "@mui/material";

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
  /** One click on a field: off → asc → desc → off, promoting it to most-primary (the wide toggles). */
  onCycle: (field: string) => void;
  /** When set (with `onRelevance`), renders a leading directionless "Relevance" segment — active
   *  whenever no field sort is applied (`value` empty). Clicking it clears field sorts → relevance. */
  relevanceLabel?: string;
  onRelevance?: () => void;
  /** Tooltip/aria label for the trailing clear (✕) button, shown only while a field sort is active
   *  (needs `onRelevance` — the ✕ clears back to relevance). */
  clearLabel?: string;
  /** Set the sort outright (empty = relevance) — used by the compact (< md) dropdown, which offers
   *  each field in both directions as explicit options. */
  onSelectSort?: (value: SortValue[]) => void;
  /** Floating label for the compact dropdown (e.g. "Sort"). */
  sortLabel?: string;
}

// A reserved value for relevance — never a real sort field, so it can't collide with `options`.
const RELEVANCE_VALUE = "__relevance__";

const dirIcon = (dir: "asc" | "desc") =>
  dir === "asc" ? (
    <ArrowUpwardIcon fontSize="small" />
  ) : (
    <ArrowDownwardIcon fontSize="small" />
  );

/**
 * A sort control for multi-column ordering. On wider screens it's a segmented `ToggleButtonGroup` —
 * each click cycles a field off → ▲asc → ▼desc → off and promotes it (rank 1·2·3 when several are
 * active), a leading "Relevance" segment is the no-field-sort state, and a trailing ✕ clears to it.
 * Below `md` (where the segments would overflow) it collapses to a plain `Select` over relevance +
 * each field × direction (single sort). Presentational — the page owns the ordered sort + options.
 */
export const SortButtons = ({
  options,
  value,
  onCycle,
  relevanceLabel,
  onRelevance,
  clearLabel,
  onSelectSort,
  sortLabel,
}: SortButtonsProps) => {
  const theme = useTheme();
  const compact = useMediaQuery(theme.breakpoints.down("md"));

  const hasRelevance = Boolean(relevanceLabel && onRelevance);
  const relevanceActive = hasRelevance && value.length === 0;

  // ---- Compact (small screens): a normal Select over relevance + each field × direction. ----
  if (compact) {
    const primary = value[0];
    const selectValue =
      relevanceActive || !primary ? RELEVANCE_VALUE : `${primary.field}:${primary.dir}`;

    return (
      <FormControl
        size="small"
        sx={{ minWidth: 150 }}
      >
        <InputLabel id="sort-select-label">{sortLabel}</InputLabel>
        <Select
          labelId="sort-select-label"
          label={sortLabel}
          value={selectValue}
          onChange={(event) => {
            const raw = event.target.value;
            if (raw === RELEVANCE_VALUE) {
              onSelectSort?.([]);
              return;
            }
            const [field, dir] = raw.split(":");
            onSelectSort?.([{ field, dir: dir === "desc" ? "desc" : "asc" }]);
          }}
        >
          {hasRelevance ? (
            <MenuItem value={RELEVANCE_VALUE}>{relevanceLabel}</MenuItem>
          ) : null}
          {options.flatMap((option) => [
            <MenuItem
              key={`${option.value}:asc`}
              value={`${option.value}:asc`}
            >
              {option.label} ↑
            </MenuItem>,
            <MenuItem
              key={`${option.value}:desc`}
              value={`${option.value}:desc`}
            >
              {option.label} ↓
            </MenuItem>,
          ])}
        </Select>
      </FormControl>
    );
  }

  // ---- Wide screens: the segmented toggle group. ----
  // The group's selected values: the relevance sentinel when no field sort, else the active fields.
  const activeValues = relevanceActive
    ? [RELEVANCE_VALUE]
    : value.map((term) => term.field);
  // The ✕ clear only makes sense when there's a field sort to clear (relevance is the fallback).
  const showClear = hasRelevance && value.length > 0;

  return (
    <Box sx={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 0.5 }}>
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
              {term ? dirIcon(term.dir) : null}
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
      {showClear ? (
        <Tooltip title={clearLabel ?? ""}>
          <IconButton
            size="small"
            onClick={() => onRelevance?.()}
            aria-label={clearLabel}
          >
            <CloseIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      ) : null}
    </Box>
  );
};
