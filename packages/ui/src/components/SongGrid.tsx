import { Box } from "@mui/material";
import type { FC, PropsWithChildren } from "react";

export type SongGridProps = PropsWithChildren;

/**
 * Minimum column width for the auto-fill song grids — the ONE knob for song-card density. The
 * column count then scales to the container: ~3 columns at a typical desktop, more on an ultrawide
 * (cards stretch to fill). ~300px keeps 3 at `lg` while filling wide screens instead of capping at
 * a fixed count. Every song list uses it — the browse rows + search + detail pages via `BrowseRow`'s
 * `minColWidth`, the collapsed search grid via {@link SongGrid} below.
 */
export const SONG_CARD_MIN_WIDTH = 300;

/**
 * Shared max width (px) for the image-rich grid pages — browse lists, search, and the grid-bearing
 * detail pages. The ONE place to tune it, so every auto-fill grid reaches the SAME column count on a
 * wide screen instead of each page picking its own cap. Narrow reading pages (song/settings/
 * downloads detail) set their own smaller width and don't use this.
 */
export const GRID_PAGE_MAX_WIDTH = 2400;

/** Responsive auto-fill grid for the horizontal song cards ({@link SONG_CARD_MIN_WIDTH}). Only the
 *  current page's tiles mount (pagination is page-based), so this stays light even on huge lists. */
export const SongGrid: FC<SongGridProps> = ({ children }) => (
  <Box
    sx={{
      display: "grid",
      gap: 2,
      gridTemplateColumns: `repeat(auto-fill, minmax(${SONG_CARD_MIN_WIDTH}px, 1fr))`,
    }}
  >
    {children}
  </Box>
);
