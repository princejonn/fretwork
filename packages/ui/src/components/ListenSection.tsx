import { Box, Divider, Stack, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";
import { EmbedPlayer } from "./EmbedPlayer";
import { ProviderButton } from "./ProviderButton";
import { providerMeta } from "./providers";

/** One external music link for a song. Structurally the contract's `SongLinkDto` (kept local so
 *  `ui` stays contract-agnostic — the page passes `song.links` straight in). Preview clips are NOT
 *  here — they play through the app-wide player (fed from a song id). */
export interface ListenLink {
  provider: string;
  url: string;
  embedUrl: string | null;
}

export interface ListenSectionProps {
  links: ListenLink[];
  /** Accessible song title, woven into embed iframe titles. */
  songLabel?: string;
}

/** The song-detail "Listen" block: inline embed players (Deezer / Apple) on top, and Shazam-style
 *  branded links out to every provider below. No preview button — that lives in the header and rides
 *  the app-wide player. Renders nothing when the song has no links. Presentational. */
export const ListenSection = ({ links, songLabel }: ListenSectionProps) => {
  const { t } = useTranslation();
  if (links.length === 0) return null;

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

      {embeds.length > 0 ? (
        <Box
          sx={{
            mb: 3,
            display: "grid",
            gap: 2,
            // Side by side once there's room (lg+, where the detail page is ~1000px wide); a single
            // column below, width-capped so a lone embed doesn't stretch too wide.
            gridTemplateColumns: { xs: "1fr", lg: "repeat(2, minmax(0, 1fr))" },
            maxWidth: { xs: 660, lg: "none" },
          }}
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
        </Box>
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
