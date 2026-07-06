import { Box } from "@mui/material";

export interface EmbedPlayerProps {
  provider: string;
  /** The provider's iframe player url (`embedUrl`). */
  embedUrl: string;
  /** Accessible iframe title (e.g. "<song> on Apple Music"). */
  title?: string;
  height?: number;
}

// Apple's music.apple.com embed is taller than Deezer's compact widget.
const defaultHeight = (provider: string): number =>
  provider === "appleMusic" ? 175 : 152;

/** An inline provider player (Deezer / Apple Music iframe). Presentational — the proxy supplies the
 *  embed url; lazy-loaded so off-screen players don't fetch. */
export const EmbedPlayer = ({ provider, embedUrl, title, height }: EmbedPlayerProps) => (
  <Box
    component="iframe"
    src={embedUrl}
    title={title ?? provider}
    loading="lazy"
    allow="autoplay; encrypted-media; clipboard-write; fullscreen"
    sx={{
      width: "100%",
      height: height ?? defaultHeight(provider),
      border: 0,
      borderRadius: 2,
      display: "block",
    }}
  />
);
