import { Box, Divider, Stack, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";
import { EmbedPlayer } from "./EmbedPlayer";
import { PreviewButton } from "./PreviewButton";
import { ProviderButton } from "./ProviderButton";
import { providerMeta } from "./providers";

/** One external music link for a song. Structurally the contract's `SongLinkDto` (kept local so
 *  `ui` stays contract-agnostic — the page passes `song.links` straight in). */
export interface ListenLink {
  provider: string;
  url: string;
  embedUrl: string | null;
  previewUrl: string | null;
}

export interface ListenSectionProps {
  links: ListenLink[];
  /** Accessible song title, woven into embed iframe titles. */
  songLabel?: string;
  /** Show the 30s preview button here. Off when the page already has a preview elsewhere (e.g. the
   *  song-detail header) — the audio is coordinated app-wide, but two buttons is redundant. */
  showPreview?: boolean;
}

// The 30s preview: Apple's clip first (most reliable), then Deezer, then any provider that has one.
const PREVIEW_PRIORITY = ["appleMusic", "deezer"];

export const pickPreviewUrl = (links: ListenLink[]): string | null => {
  for (const provider of PREVIEW_PRIORITY) {
    const hit = links.find((l) => l.provider === provider && l.previewUrl);
    if (hit?.previewUrl) return hit.previewUrl;
  }
  return links.find((l) => l.previewUrl)?.previewUrl ?? null;
};

/** The song-detail "Listen" block: a single 30s preview button on top, inline embed players (Deezer
 *  / Apple) in the middle, and Shazam-style branded links for every provider at the bottom. Renders
 *  nothing when the song has no links. Presentational — the proxy owns the links. */
export const ListenSection = ({
  links,
  songLabel,
  showPreview = true,
}: ListenSectionProps) => {
  const { t } = useTranslation();
  if (links.length === 0) return null;

  const previewUrl = pickPreviewUrl(links);
  const embeds = links.filter((l) => l.embedUrl);

  return (
    <Box component="section">
      <Divider sx={{ my: 3 }} />
      <Typography
        variant="h5"
        sx={{ fontWeight: 700, mb: 2 }}
      >
        {t("song.listen")}
      </Typography>

      {showPreview && previewUrl ? (
        <Box sx={{ mb: 3 }}>
          <PreviewButton url={previewUrl} />
        </Box>
      ) : null}

      {embeds.length > 0 ? (
        <Stack
          spacing={2}
          sx={{ mb: 3, maxWidth: 660 }}
        >
          {embeds.map((link) => (
            <EmbedPlayer
              key={link.provider}
              provider={link.provider}
              embedUrl={link.embedUrl as string}
              title={
                songLabel
                  ? `${songLabel} — ${providerMeta(link.provider).label}`
                  : providerMeta(link.provider).label
              }
            />
          ))}
        </Stack>
      ) : null}

      <Stack
        direction="row"
        sx={{ flexWrap: "wrap", gap: 1 }}
      >
        {links.map((link) => (
          <ProviderButton
            key={link.provider}
            provider={link.provider}
            url={link.url}
            label={t(`provider.${link.provider}`, {
              defaultValue: providerMeta(link.provider).label,
            })}
          />
        ))}
      </Stack>
    </Box>
  );
};
