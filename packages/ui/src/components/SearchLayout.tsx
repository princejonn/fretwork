import { Box, Stack, Typography } from "@mui/material";
import type { FC, PropsWithChildren, ReactNode } from "react";
import { LETTER_RAIL_GUTTER, LETTER_RAIL_QUERY } from "./LetterBar";
import { SearchField } from "./SearchField";
import { GRID_PAGE_MAX_WIDTH } from "./SongGrid";

export interface SearchLayoutProps extends PropsWithChildren {
  /** Page heading. Omit it (e.g. the Search page — the global bar + results are heading enough). */
  title?: string;
  /** The hero search value + handler. Optional — omit `onSearchChange` and no search field renders
   *  (browse pages have no text search; searching lives on `/search`). */
  search?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  /** Advanced filter knobs, rendered between the hero search and the sort bar — the ONLY thing that
   *  sets the advanced Search page apart from the plain list pages (which pass nothing here). */
  filters?: ReactNode;
  /** The sort control (e.g. `SortButtons`), below the filters. */
  sort?: ReactNode;
  /** Optional trailing action in the sort row, right-aligned (e.g. a Clear-all button). */
  sortAction?: ReactNode;
  /** A–Z letter bar (its own fixed rail when it fits, else an inline dropdown beside the sort). */
  letterBar?: ReactNode;
  /** Below the results — e.g. a `PaginationBar`. */
  footer?: ReactNode;
}

/**
 * The shared catalog-page frame: a title, a hero search input on top, optional advanced filter knobs,
 * a sort bar, then the results (`children`) + footer. Every list/search page — Search, Artists, Albums,
 * Genres, Festival, Setlists — uses it so they look identical; the advanced Search page is just this
 * frame plus its extra `filters`. Presentational: the page/container owns the search value + the slots
 * (and the results' own loading/empty states).
 */
export const SearchLayout: FC<SearchLayoutProps> = ({
  title,
  search,
  onSearchChange,
  searchPlaceholder,
  filters,
  sort,
  sortAction,
  letterBar,
  children,
  footer,
}) => (
  <Box
    sx={{
      maxWidth: GRID_PAGE_MAX_WIDTH,
      mx: "auto",
      // Reserve room for the A–Z rail (position: fixed at the right edge) so the widened grid tiles
      // don't slide under it — only when a letter bar is present and only where it renders as the rail.
      ...(letterBar && {
        [`@media ${LETTER_RAIL_QUERY}`]: { pr: `${LETTER_RAIL_GUTTER}px` },
      }),
    }}
  >
    {title ? (
      <Typography
        variant="h4"
        sx={{ mb: 3, fontWeight: 700 }}
      >
        {title}
      </Typography>
    ) : null}

    {onSearchChange ? (
      <SearchField
        value={search ?? ""}
        onChange={onSearchChange}
        placeholder={searchPlaceholder}
        prominent
      />
    ) : null}

    {filters ? <Box sx={{ mt: filters && onSearchChange ? 3 : 0 }}>{filters}</Box> : null}

    {sort || sortAction || letterBar ? (
      <Stack
        direction="row"
        sx={{
          mt: 3,
          mb: 1,
          flexWrap: "wrap",
          gap: 1,
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        {/* Sort on the left; the letter-bar "Jump" (and any action) right-aligned opposite it. */}
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, alignItems: "center" }}>
          {sort}
        </Box>
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, alignItems: "center" }}>
          {letterBar}
          {sortAction}
        </Box>
      </Stack>
    ) : null}

    <Box sx={{ mt: 2 }}>{children}</Box>

    {footer}
  </Box>
);
