import { Stack } from "@mui/material";
import { DownloadButton } from "./DownloadButton";
import { PreviewButton } from "./PreviewButton";
import { SubscribeButton } from "./SubscribeButton";
import { ViewButton } from "./ViewButton";

export interface SongActionsProps {
  /** Preview (play/pause the 30s clip via the app player). Shown when `onPreview` is set. */
  onPreview?: () => void;
  previewActive?: boolean;
  previewLoading?: boolean;
  /** View (open the chart-preview player for the song's pinned chart). Shown when `onView` is set. */
  onView?: () => void;
  /** Download the pinned chart (Electron). Shown when `onDownload` is set. */
  onDownload?: () => void;
  /** Subscribe to the pinned chart (Phase 2). Shown when `onSubscribe` is set; download wins if both. */
  onSubscribe?: () => void;
  size?: "small" | "medium" | "large";
}

/** The song-detail header's action row — the big, chunky, solid action buttons (one colour each):
 *  Preview · View · Download/Subscribe. Each renders only when its handler is provided, so the same
 *  row covers public web (Preview + View), Electron (+ Download) and Phase-2 (+ Subscribe). Wraps on
 *  narrow widths. Presentational — the page/container binds the handlers + player state. */
export const SongActions = ({
  onPreview,
  previewActive,
  previewLoading,
  onView,
  onDownload,
  onSubscribe,
  size = "large",
}: SongActionsProps) => (
  <Stack
    direction="row"
    spacing={1.5}
    sx={{ flexWrap: "wrap", gap: 1.5 }}
  >
    {onPreview ? (
      <PreviewButton
        active={previewActive}
        loading={previewLoading}
        onClick={onPreview}
        size={size}
      />
    ) : null}
    {onView ? (
      <ViewButton
        onClick={onView}
        size={size}
      />
    ) : null}
    {onDownload ? (
      <DownloadButton
        onClick={onDownload}
        size={size}
      />
    ) : onSubscribe ? (
      <SubscribeButton
        onClick={onSubscribe}
        size={size}
      />
    ) : null}
  </Stack>
);
