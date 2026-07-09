import { Autocomplete, Box, TextField, Typography } from "@mui/material";

/** One selectable suggestion: entity `id`, display `name`, and a `songs` count. */
export interface SuggestOption {
  id: string;
  name: string;
  songs: number;
}

export interface SuggestFieldProps {
  label: string;
  placeholder?: string;
  /** Selected items (rendered as chips). */
  value: SuggestOption[];
  onChange: (value: SuggestOption[]) => void;
  /** Current suggestions to offer (already server-filtered by the typed input). */
  options: SuggestOption[];
  /** The typed text (the container debounces it before fetching). */
  inputValue: string;
  onInputChange: (value: string) => void;
  loading?: boolean;
  /** Per-option count label, e.g. `(n) => "192 songs"`. */
  songsLabel: (count: number) => string;
  /** Shown when the dropdown is open with no options (too few chars / no matches). */
  noOptionsText?: string;
  minWidth?: number;
  /** Minimum width of the dropdown list — wider than the (compact) input so long names breathe. */
  listMinWidth?: number;
}

/**
 * A controlled multi-select autocomplete: pick entities (name + song count) from server-supplied
 * suggestions, shown as chips. Presentational — a container owns the debounce + fetch and feeds
 * `options`/`loading`. Selected values carry their `id`, so callers filter by id.
 */
export const SuggestField = ({
  label,
  placeholder,
  value,
  onChange,
  options,
  inputValue,
  onInputChange,
  loading = false,
  songsLabel,
  noOptionsText,
  minWidth = 200,
  listMinWidth = 320,
}: SuggestFieldProps) => (
  <Autocomplete
    multiple
    size="small"
    value={value}
    onChange={(_, next) => onChange(next)}
    inputValue={inputValue}
    onInputChange={(_, next) => onInputChange(next)}
    options={options}
    loading={loading}
    // Anchor the dropdown to the input's bottom-left (grow down + right, not from the centre) and let
    // it grow past the compact input; `minWidth` floors it so names breathe.
    slotProps={{
      popper: { placement: "bottom-start", style: { minWidth: listMinWidth } },
    }}
    // The server already filtered by the typed input — never re-filter client-side.
    filterOptions={(opts) => opts}
    getOptionLabel={(option) => option.name}
    isOptionEqualToValue={(a, b) => a.id === b.id}
    noOptionsText={noOptionsText}
    renderOption={(props, option) => {
      const { key, ...rest } = props;
      return (
        <Box
          component="li"
          key={key}
          {...rest}
        >
          {/* Inner box owns the layout so `space-between` has full width to push the count right. */}
          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "baseline",
              width: "100%",
              gap: 2,
            }}
          >
            <span>{option.name}</span>
            <Typography
              component="span"
              variant="caption"
              color="text.secondary"
              sx={{ flexShrink: 0 }}
            >
              {songsLabel(option.songs)}
            </Typography>
          </Box>
        </Box>
      );
    }}
    renderInput={(params) => (
      <TextField
        {...params}
        label={label}
        placeholder={value.length === 0 ? placeholder : undefined}
      />
    )}
    // Full width on mobile (input + dropdown span the row); compact on ≥sm so the filter row wraps.
    sx={{ width: { xs: "100%", sm: "auto" }, minWidth: { sm: minWidth } }}
  />
);
