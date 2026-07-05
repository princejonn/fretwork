import { useBrowseArtists, useBrowseGenres } from "@fretwork/api-client";
import { BrowseRow, MediaCard } from "@fretwork/ui";
import { Box, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";

// A page may fetch directly (act as its own container) while the wiring lives in exactly one place —
// this Browse landing isn't duplicated. All presentation (states, grid, cards) is dumb `ui`.
export const HomePage = () => {
  const { t } = useTranslation();
  const genres = useBrowseGenres();
  const artists = useBrowseArtists();

  return (
    <Box sx={{ maxWidth: 1400, mx: "auto" }}>
      <Typography
        variant="h4"
        sx={{ mb: 4, fontWeight: 700 }}
      >
        {t("browse.title")}
      </Typography>

      <BrowseRow
        title={t("browse.genres")}
        loading={genres.isPending}
        error={genres.isError}
      >
        {genres.data?.data.map((genre) => (
          <MediaCard
            key={genre.id}
            title={genre.name}
            subtitle={t("browse.songCount", { count: genre.songCount })}
            imageUrl={genre.artUrl}
          />
        ))}
      </BrowseRow>

      <BrowseRow
        title={t("browse.popularArtists")}
        loading={artists.isPending}
        error={artists.isError}
      >
        {artists.data?.data.map((artist) => (
          <MediaCard
            key={artist.id}
            title={artist.name}
            subtitle={t("browse.songCount", { count: artist.songCount })}
            imageUrl={artist.imageUrl ?? artist.artUrl}
          />
        ))}
      </BrowseRow>
    </Box>
  );
};
