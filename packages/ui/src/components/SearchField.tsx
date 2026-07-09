import ClearIcon from "@mui/icons-material/Clear";
import SearchIcon from "@mui/icons-material/Search";
import { IconButton, InputAdornment, TextField } from "@mui/material";
import { useTranslation } from "react-i18next";

export interface SearchFieldProps {
  value: string;
  onChange: (value: string) => void;
  /** Overrides the translated default (`search.filter`). */
  placeholder?: string;
  /** Prominent hero styling for the advanced-search query: full width, larger text, a bottom-border
   *  (MUI `standard`) underline instead of the boxed outline. Default is the compact browse filter. */
  prominent?: boolean;
}

/** A simple controlled filter input (search icon + clear button). Presentational — the page/container
 *  owns the value and what to do with it. Compact by default (the per-page browse filter); `prominent`
 *  makes it the full-width hero query on the advanced-search page. */
export const SearchField = ({
  value,
  onChange,
  placeholder,
  prominent = false,
}: SearchFieldProps) => {
  const { t } = useTranslation();
  return (
    <TextField
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder ?? t("search.filter")}
      variant={prominent ? "standard" : "outlined"}
      size={prominent ? "medium" : "small"}
      fullWidth
      slotProps={{
        input: {
          startAdornment: (
            <InputAdornment position="start">
              <SearchIcon fontSize={prominent ? "medium" : "small"} />
            </InputAdornment>
          ),
          endAdornment: value ? (
            <InputAdornment position="end">
              <IconButton
                aria-label={t("a11y.clearFilter")}
                size={prominent ? "medium" : "small"}
                onClick={() => onChange("")}
              >
                <ClearIcon fontSize={prominent ? "medium" : "small"} />
              </IconButton>
            </InputAdornment>
          ) : null,
        },
      }}
      sx={
        prominent
          ? { "& .MuiInputBase-input": { fontSize: "1.35rem", py: 1 } }
          : { maxWidth: 440 }
      }
    />
  );
};
