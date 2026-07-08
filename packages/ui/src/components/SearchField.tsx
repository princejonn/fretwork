import ClearIcon from "@mui/icons-material/Clear";
import SearchIcon from "@mui/icons-material/Search";
import { IconButton, InputAdornment, TextField } from "@mui/material";
import { useTranslation } from "react-i18next";

export interface SearchFieldProps {
  value: string;
  onChange: (value: string) => void;
  /** Overrides the translated default (`search.filter`). */
  placeholder?: string;
}

/** A simple controlled filter input (search icon + clear button). Presentational — the page/container
 *  owns the value and what to do with it. For the basic per-page browse filter, not advanced search. */
export const SearchField = ({ value, onChange, placeholder }: SearchFieldProps) => {
  const { t } = useTranslation();
  return (
    <TextField
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder ?? t("search.filter")}
      size="small"
      fullWidth
      slotProps={{
        input: {
          startAdornment: (
            <InputAdornment position="start">
              <SearchIcon fontSize="small" />
            </InputAdornment>
          ),
          endAdornment: value ? (
            <InputAdornment position="end">
              <IconButton
                aria-label={t("a11y.clearFilter")}
                size="small"
                onClick={() => onChange("")}
              >
                <ClearIcon fontSize="small" />
              </IconButton>
            </InputAdornment>
          ) : null,
        },
      }}
      sx={{ maxWidth: 440 }}
    />
  );
};
