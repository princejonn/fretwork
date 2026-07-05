import { Box, Typography } from "@mui/material";
import type { ReactNode } from "react";
import { BrowseRow } from "./BrowseRow";
import { SearchField } from "./SearchField";

export interface BrowsePageProps {
  title: string;
  search: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
  loading?: boolean;
  error?: boolean;
  emptyText?: string;
  /** The result tiles (e.g. MediaCards), when loaded. */
  children?: ReactNode;
}

/** The shared browse-list page layout: a title, a simple filter field, and the filtered grid (with
 *  its loading/error/empty states). Presentational — the page/container feeds it the filter value +
 *  query status + tiles. Used by the Genres / Artists / Albums / Setlists pages. */
export const BrowsePage = ({
  title,
  search,
  onSearchChange,
  searchPlaceholder,
  loading,
  error,
  emptyText,
  children,
}: BrowsePageProps) => (
  <Box sx={{ maxWidth: 1400, mx: "auto" }}>
    <Typography
      variant="h4"
      sx={{ mb: 3, fontWeight: 700 }}
    >
      {title}
    </Typography>
    <Box sx={{ mb: 4 }}>
      <SearchField
        value={search}
        onChange={onSearchChange}
        placeholder={searchPlaceholder}
      />
    </Box>
    <BrowseRow
      loading={loading}
      error={error}
      emptyText={emptyText}
    >
      {children}
    </BrowseRow>
  </Box>
);
