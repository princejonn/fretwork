import MusicNoteIcon from "@mui/icons-material/MusicNote";
import { Box, Skeleton, Stack, Typography } from "@mui/material";
import type { ReactNode } from "react";

export interface DetailHeaderProps {
  title?: string;
  subtitle?: string;
  imageUrl?: string | null;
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
  loading,
  children,
}: DetailHeaderProps) => (
  <Stack
    direction={{ xs: "column", sm: "row" }}
    spacing={3}
    sx={{ mb: 5, alignItems: { sm: "flex-end" } }}
  >
    {loading ? (
      <Skeleton
        variant="rounded"
        sx={{ width: SIZE, height: SIZE, flexShrink: 0 }}
      />
    ) : imageUrl ? (
      <Box
        component="img"
        src={imageUrl}
        alt={title}
        sx={{
          width: SIZE,
          height: SIZE,
          borderRadius: 3,
          objectFit: "cover",
          flexShrink: 0,
        }}
      />
    ) : (
      <Box
        sx={{
          width: SIZE,
          height: SIZE,
          borderRadius: 3,
          flexShrink: 0,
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
