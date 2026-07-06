import { Box, Stack, Typography } from "@mui/material";
import type { ReactNode } from "react";
import { BrowseRow } from "./BrowseRow";
import { SearchField } from "./SearchField";

export interface BrowsePageProps {
  title: string;
  search: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
  /** Optional sort control (e.g. a SortControl) shown beside the filter. */
  sort?: ReactNode;
  /** Optional A–Z letter bar (fixed rail when it fits, else an inline dropdown beside the filter). */
  letterBar?: ReactNode;
  loading?: boolean;
  error?: boolean;
  emptyText?: string;
  /** The result tiles (e.g. MediaCards), when loaded. */
  children?: ReactNode;
  /** Shown under the grid (e.g. a PaginationBar). */
  footer?: ReactNode;
}

/** The shared browse-list page layout: a title, a simple filter field, and the filtered grid (with
 *  its loading/error/empty states). Presentational — the page/container feeds it the filter value +
 *  query status + tiles. Used by the Genres / Artists / Albums / Setlists pages. */
export const BrowsePage = ({
  title,
  search,
  onSearchChange,
  searchPlaceholder,
  sort,
  letterBar,
  loading,
  error,
  emptyText,
  children,
  footer,
}: BrowsePageProps) => (
  <Box sx={{ maxWidth: 1400, mx: "auto" }}>
    <Typography
      variant="h4"
      sx={{ mb: 3, fontWeight: 700 }}
    >
      {title}
    </Typography>
    <Stack
      direction={{ xs: "column", sm: "row" }}
      spacing={2}
      sx={{ mb: 4, alignItems: { sm: "center" } }}
    >
      <SearchField
        value={search}
        onChange={onSearchChange}
        placeholder={searchPlaceholder}
      />
      {sort}
      {letterBar}
    </Stack>
    <BrowseRow
      loading={loading}
      error={error}
      emptyText={emptyText}
    >
      {children}
    </BrowseRow>
    {footer}
  </Box>
);
