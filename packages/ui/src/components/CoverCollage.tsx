import MusicNoteIcon from "@mui/icons-material/MusicNote";
import { Box } from "@mui/material";

export interface CoverCollageProps {
  /** Up to 4 proxy-built covers, laid out by count: 1 → single cover · 2 → stacked (top / bottom) ·
   *  3 → 2 on top + 1 spanning the bottom · 4 → 2×2 · 0 → a music-note placeholder. Fills its parent,
   *  which owns the size/aspect/rounding (via overflow). */
  tiles: string[];
}

const tileSx = {
  width: "100%",
  height: "100%",
  objectFit: "cover",
  display: "block",
  // Grid items default to min-width/height: auto, so an image's intrinsic size would grow the 1fr
  // tracks past the container (only the first cover shows). Let them shrink to the track.
  minWidth: 0,
  minHeight: 0,
} as const;

const gridSx = {
  width: "100%",
  height: "100%",
  display: "grid",
} as const;

const Tile = ({ src, span }: { src: string; span?: boolean }) => (
  <Box
    component="img"
    src={src}
    alt=""
    sx={span ? { ...tileSx, gridColumn: "1 / -1" } : tileSx}
  />
);

/** A cover collage for setlists with no curated box art, built from their top album covers. Layout
 *  adapts to the cover count (see props). Presentational; fills its parent (the caller sizes + clips). */
export const CoverCollage = ({ tiles }: CoverCollageProps) => {
  if (tiles.length === 0)
    return (
      <Box
        sx={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          bgcolor: "action.hover",
          color: "text.disabled",
        }}
      >
        <MusicNoteIcon sx={{ fontSize: 40 }} />
      </Box>
    );

  if (tiles.length === 1)
    return (
      <Box
        component="img"
        src={tiles[0]}
        alt=""
        sx={tileSx}
      />
    );

  // 2 → stacked top/bottom.
  if (tiles.length === 2)
    return (
      <Box sx={{ ...gridSx, gridTemplateColumns: "1fr", gridTemplateRows: "1fr 1fr" }}>
        <Tile src={tiles[0]} />
        <Tile src={tiles[1]} />
      </Box>
    );

  // 3 → two on top, one spanning the bottom.
  if (tiles.length === 3)
    return (
      <Box
        sx={{ ...gridSx, gridTemplateColumns: "1fr 1fr", gridTemplateRows: "1fr 1fr" }}
      >
        <Tile src={tiles[0]} />
        <Tile src={tiles[1]} />
        <Tile
          src={tiles[2]}
          span
        />
      </Box>
    );

  // 4 (or more, first 4) → 2×2.
  return (
    <Box sx={{ ...gridSx, gridTemplateColumns: "1fr 1fr", gridTemplateRows: "1fr 1fr" }}>
      {tiles.slice(0, 4).map((src, i) => (
        <Tile
          key={i}
          src={src}
        />
      ))}
    </Box>
  );
};
