import { Card, CardActionArea, Stack, Typography } from "@mui/material";
import { Box } from "@mui/material";
import { CoverCollage } from "./CoverCollage";

export interface CollageCardProps {
  title: string;
  subtitle?: string | null;
  /** Up to 4 proxy-built covers for the collage (see `CoverCollage`). */
  tiles: string[];
  onClick?: () => void;
}

/** A horizontal setlist row — a 2×2 cover collage on the left, title + subtitle on the right. Used
 *  for community/custom setlists, which have no box art; their collage is built from top-song covers. */
export const CollageCard = ({ title, subtitle, tiles, onClick }: CollageCardProps) => (
  <Card
    elevation={0}
    sx={{ bgcolor: "background.paper", height: "100%" }}
  >
    <CardActionArea onClick={onClick}>
      <Stack
        direction="row"
        spacing={1.5}
        sx={{ alignItems: "center", p: 1 }}
      >
        <Box
          sx={{
            width: 72,
            height: 72,
            flexShrink: 0,
            borderRadius: 1,
            overflow: "hidden",
          }}
        >
          <CoverCollage tiles={tiles} />
        </Box>
        <Box sx={{ minWidth: 0 }}>
          <Typography
            variant="subtitle1"
            noWrap
            title={title}
            sx={{ fontWeight: 600 }}
          >
            {title}
          </Typography>
          {subtitle ? (
            <Typography
              variant="body2"
              color="text.secondary"
              noWrap
            >
              {subtitle}
            </Typography>
          ) : null}
        </Box>
      </Stack>
    </CardActionArea>
  </Card>
);
