import { Box } from "@mui/material";
import { useEffect, useRef, type FC } from "react";
// Side-effect import registers the <chart-preview-player> custom element + augments
// HTMLElementTagNameMap (so document.createElement is typed). THREE.js-based; client-only.
import "chart-preview";
import type { Difficulty, Instrument } from "chart-preview";

/** The renderer's playback state (from its `player-statechange` event). */
export type ChartPreviewStatus =
  "idle" | "loading" | "ready" | "playing" | "paused" | "seeking" | "ended" | "error";

export interface ChartPreviewPlayerProps {
  /** URL to the chart's `.sng`. Our proxy `sngUrl` (= `downloadUrl`) works as-is — the preview
   *  renders the note highway + audio and ignores the video track (enchor's CDN allows the fetch). */
  sngUrl: string;
  /** Instrument key to render (`guitar`/`bass`/`drums`/`keys`/…) — a charted, renderer-supported one
   *  (the endpoint excludes vocals; the client picks from settings). */
  instrument: string;
  /** Difficulty tier (`expert`/`hard`/`medium`/`easy`). */
  difficulty: string;
  /** Notified as the renderer loads/plays — lets the host show a loading spinner / error state. */
  onStatusChange?: (status: ChartPreviewStatus) => void;
}

/**
 * A "watch the chart play" preview: the 3D note highway scrolling in sync with the song audio,
 * rendered by the `chart-preview` web component. Framework-agnostic custom element wrapped for React:
 * mounted imperatively (custom elements don't type-check as JSX) and driven via `loadFromUrl`.
 * Presentational — the host supplies the `.sng` URL + instrument/difficulty (resolved from settings).
 */
export const ChartPreviewPlayer: FC<ChartPreviewPlayerProps> = ({
  sngUrl,
  instrument,
  difficulty,
  onStatusChange,
}) => {
  const hostRef = useRef<HTMLDivElement>(null);
  // Keep the latest status callback without re-running the load effect.
  const onStatusRef = useRef(onStatusChange);
  onStatusRef.current = onStatusChange;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const player = document.createElement("chart-preview-player");
    player.style.width = "100%";
    player.style.height = "100%";
    host.appendChild(player);

    const onState = (e: Event) =>
      onStatusRef.current?.(
        (e as CustomEvent<{ state: ChartPreviewStatus }>).detail.state,
      );
    const onError = () => onStatusRef.current?.("error");
    player.addEventListener("player-statechange", onState);
    player.addEventListener("player-error", onError);

    const controller = new AbortController();
    void player
      .loadFromUrl({
        url: sngUrl,
        instrument: instrument as Instrument,
        difficulty: difficulty as Difficulty,
        signal: controller.signal,
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          console.error("chart-preview loadFromUrl failed", error);
      });

    return () => {
      controller.abort();
      player.removeEventListener("player-statechange", onState);
      player.removeEventListener("player-error", onError);
      player.remove();
    };
  }, [sngUrl, instrument, difficulty]);

  return (
    <Box
      ref={hostRef}
      sx={(theme) => ({
        width: "100%",
        height: "100%",
        bgcolor: "#0b0b0e",
        // Theme the web component's built-in controls: it reads these CSS custom properties inside its
        // shadow DOM, and custom properties inherit through the shadow boundary. The 3D highway is
        // always dark, so the control chrome stays dark in both app modes — only the accent + error
        // follow our palette.
        "--accent-color": theme.palette.primary.main,
        "--error-color": theme.palette.error.main,
        "--player-bg": "#0b0b0e",
        "--controls-bg": "rgba(20,20,26,0.72)",
        "--controls-hover-bg": "rgba(255,255,255,0.12)",
        "--text-color": "#f5f5f7",
        "--text-muted": "rgba(245,245,247,0.62)",
        "--slider-track-bg": "rgba(255,255,255,0.22)",
        "--shadow-color": "rgba(0,0,0,0.5)",
      })}
    />
  );
};
