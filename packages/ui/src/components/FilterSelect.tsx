import {
  Checkbox,
  Chip,
  FormControl,
  InputLabel,
  ListItemText,
  MenuItem,
  Select,
} from "@mui/material";

export interface FilterOption {
  value: string;
  label: string;
}

export interface FilterSelectProps {
  label: string;
  options: FilterOption[];
  /** Selected option values. */
  value: string[];
  onChange: (value: string[]) => void;
  /** Min width of the control. */
  minWidth?: number;
}

/** A multi-select dropdown with checkboxes — the building block for the search facets (instruments,
 *  difficulties, flags, issues …). Presentational: the page owns the options and the selection (kept
 *  in the URL). Shows the picked count as the collapsed value. */
export const FilterSelect = ({
  label,
  options,
  value,
  onChange,
  minWidth = 160,
}: FilterSelectProps) => {
  const labelById = new Map(options.map((o) => [o.value, o.label]));

  return (
    <FormControl
      size="small"
      // Full width on mobile (matches the suggest facets); compact on ≥sm so the filter row wraps.
      sx={{ width: { xs: "100%", sm: "auto" }, minWidth: { sm: minWidth } }}
    >
      <InputLabel id={`filter-${label}`}>{label}</InputLabel>
      <Select
        multiple
        labelId={`filter-${label}`}
        label={label}
        value={value}
        onChange={(event) => {
          const next = event.target.value;
          onChange(typeof next === "string" ? next.split(",") : next);
        }}
        renderValue={(selected) =>
          selected.length === 1 ? (
            (labelById.get(selected[0]) ?? selected[0])
          ) : (
            <Chip
              size="small"
              label={selected.length}
            />
          )
        }
      >
        {options.map((option) => (
          <MenuItem
            key={option.value}
            value={option.value}
          >
            <Checkbox checked={value.includes(option.value)} />
            <ListItemText primary={option.label} />
          </MenuItem>
        ))}
      </Select>
    </FormControl>
  );
};
