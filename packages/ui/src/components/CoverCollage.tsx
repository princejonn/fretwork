import MusicNoteIcon from "@mui/icons-material/MusicNote";
import { Box } from "@mui/material";

export interface CoverCollageProps {
  /** Up to 4 proxy-built covers. 2–4 → a 2×2 grid (blanks filled muted); 1 → a single cover; 0 → a
   *  music-note placeholder. Fills its parent, which owns the size/aspect/rounding (via overflow). */
  tiles: string[];
}

const tileSx = {
  width: "100%",
  height: "100%",
  objectFit: "cover",
  display: "block",
} as const;

/** A cover collage for setlists with no curated box art — a 2×2 grid of their top album covers.
 *  Presentational; fills its parent container (the caller sizes + clips it). */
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

  return (
    <Box
      sx={{
        width: "100%",
        height: "100%",
        display: "grid",
        gridTemplateColumns: "1fr 1fr",
        gridTemplateRows: "1fr 1fr",
      }}
    >
      {[0, 1, 2, 3].map((i) =>
        tiles[i] ? (
          <Box
            key={i}
            component="img"
            src={tiles[i]}
            alt=""
            sx={tileSx}
          />
        ) : (
          <Box
            key={i}
            sx={{ width: "100%", height: "100%", bgcolor: "action.hover" }}
          />
        ),
      )}
    </Box>
  );
};
