import MusicNoteIcon from "@mui/icons-material/MusicNote";
import { Box, Skeleton, Stack, Typography } from "@mui/material";
import type { ReactNode } from "react";
import { CoverCollage } from "./CoverCollage";

export interface DetailHeaderProps {
  title?: string;
  subtitle?: string;
  imageUrl?: string | null;
  /** Up to 4 covers for a 2×2 collage hero — used only when `imageUrl` is absent (a coverless
   *  setlist). Ignored when `imageUrl` is set. */
  imageTiles?: string[];
  /** Makes the hero image a button (e.g. a song's album art → the album page). */
  onImageClick?: () => void;
  /** A node overlaid on the art's bottom-right corner, spilling 25% past it (e.g. a song's artist
   *  avatar over its album cover). */
  imageOverlay?: ReactNode;
  loading?: boolean;
  /** Optional actions/meta under the subtitle. */
  children?: ReactNode;
}

const SIZE = 200;

/** A detail-page hero: large art beside a title + subtitle (+ optional actions). Presentational —
 *  fed by a page/container. Shows a placeholder tile when the proxy has no art. */
export const DetailHeader = ({
  title,
  subtitle,
  imageUrl,
  imageTiles,
  onImageClick,
  imageOverlay,
  loading,
  children,
}: DetailHeaderProps) => (
  <Stack
    direction={{ xs: "column", sm: "row" }}
    spacing={3}
    sx={{ mb: 5, alignItems: { sm: "flex-end" } }}
  >
    {/* Pin to the art's width: without it the column layout's default `align-items: stretch` (xs)
        stretches this box full-width, so the bottom-right overlay anchors to the page edge, not the
        art. */}
    <Box sx={{ position: "relative", flexShrink: 0, width: SIZE }}>
      {loading ? (
        <Skeleton
          variant="rounded"
          sx={{ width: SIZE, height: SIZE }}
        />
      ) : imageUrl ? (
        <Box
          component="img"
          src={imageUrl}
          alt={title}
          onClick={onImageClick}
          sx={{
            width: SIZE,
            height: SIZE,
            borderRadius: 3,
            objectFit: "cover",
            display: "block",
            cursor: onImageClick ? "pointer" : undefined,
          }}
        />
      ) : imageTiles && imageTiles.length > 0 ? (
        <Box sx={{ width: SIZE, height: SIZE, borderRadius: 3, overflow: "hidden" }}>
          <CoverCollage tiles={imageTiles} />
        </Box>
      ) : (
        <Box
          sx={{
            width: SIZE,
            height: SIZE,
            borderRadius: 3,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            bgcolor: "action.hover",
            color: "text.disabled",
          }}
        >
          <MusicNoteIcon sx={{ fontSize: 64 }} />
        </Box>
      )}
      {!loading && imageOverlay ? (
        <Box
          sx={{
            position: "absolute",
            bottom: 0,
            right: 0,
            transform: "translate(25%, 25%)",
          }}
        >
          {imageOverlay}
        </Box>
      ) : null}
    </Box>
    <Box sx={{ minWidth: 0 }}>
      {loading ? (
        <Skeleton
          width={280}
          height={56}
        />
      ) : (
        <Typography
          variant="h3"
          sx={{ fontWeight: 700 }}
        >
          {title}
        </Typography>
      )}
      {subtitle ? (
        <Typography
          variant="subtitle1"
          color="text.secondary"
          sx={{ mt: 1 }}
        >
          {subtitle}
        </Typography>
      ) : null}
      {children}
    </Box>
  </Stack>
);
