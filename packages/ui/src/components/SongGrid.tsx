import { Box } from "@mui/material";
import type { FC, PropsWithChildren } from "react";

export type SongGridProps = PropsWithChildren;

/**
 * Column count per breakpoint for the horizontal song cards — the ONE place to tune song-card
 * density. Used by both {@link SongGrid} (search) and the browse rows (via `BrowseRow`'s `columns`),
 * so every song list matches. 1 on mobile, 2 from `md`, 3 from `lg` (desktop); add `xl: 4` for
 * ultrawide. Tune here.
 */
export const SONG_CARD_COLUMNS = { xs: 1, md: 2, lg: 3 } as const;

/** Turn a `{ breakpoint: count }` map into an MUI responsive `gridTemplateColumns` value. */
export const toGridColumns = (
  columns: Partial<Record<"xs" | "sm" | "md" | "lg" | "xl", number>>,
): Record<string, string> =>
  Object.fromEntries(Object.entries(columns).map(([bp, n]) => [bp, `repeat(${n}, 1fr)`]));

/** Responsive grid for the horizontal song cards ({@link SONG_CARD_COLUMNS}). Only the current
 *  page's tiles mount (pagination is page-based), so this stays light even on huge lists. */
export const SongGrid: FC<SongGridProps> = ({ children }) => (
  <Box
    sx={{
      display: "grid",
      gap: 2,
      gridTemplateColumns: toGridColumns(SONG_CARD_COLUMNS),
    }}
  >
    {children}
  </Box>
);
