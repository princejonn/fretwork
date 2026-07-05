import ArrowDownwardIcon from "@mui/icons-material/ArrowDownward";
import ArrowUpwardIcon from "@mui/icons-material/ArrowUpward";
import {
  FormControl,
  IconButton,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  Tooltip,
} from "@mui/material";
import { useTranslation } from "react-i18next";

export interface SortOption {
  value: string;
  label: string;
}

export interface SortControlProps {
  options: SortOption[];
  /** Current sort field. */
  value: string;
  dir: "asc" | "desc";
  onChange: (value: string, dir: "asc" | "desc") => void;
  /** Overrides the translated "Sort by" label. */
  label?: string;
}

/** A field select + an asc/desc toggle. Presentational — the page/container owns the options and the
 *  chosen sort (kept in the URL). */
export const SortControl = ({
  options,
  value,
  dir,
  onChange,
  label,
}: SortControlProps) => {
  const { t } = useTranslation();
  const sortLabel = label ?? t("sort.by");

  return (
    <Stack
      direction="row"
      spacing={1}
      sx={{ alignItems: "center" }}
    >
      <FormControl
        size="small"
        sx={{ minWidth: 160 }}
      >
        <InputLabel id="sort-field-label">{sortLabel}</InputLabel>
        <Select
          labelId="sort-field-label"
          label={sortLabel}
          value={value}
          onChange={(event) => onChange(event.target.value, dir)}
        >
          {options.map((option) => (
            <MenuItem
              key={option.value}
              value={option.value}
            >
              {option.label}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
      <Tooltip title={dir === "asc" ? t("sort.asc") : t("sort.desc")}>
        <IconButton
          aria-label={dir === "asc" ? "sort ascending" : "sort descending"}
          onClick={() => onChange(value, dir === "asc" ? "desc" : "asc")}
        >
          {dir === "asc" ? <ArrowUpwardIcon /> : <ArrowDownwardIcon />}
        </IconButton>
      </Tooltip>
    </Stack>
  );
};
