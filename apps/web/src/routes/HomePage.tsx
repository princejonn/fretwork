import {
  useBrowseArtists,
  useBrowseGenres,
  useBrowseSetlists,
  useRecentCharts,
} from "@fretwork/api-client";
import { BrowseRow, MediaCard } from "@fretwork/ui";
import { Box, Button } from "@mui/material";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

const ROW_SIZE = 18;
const COVER_ASPECT = "3 / 4";
// Home leads with the most-popular, then most-charted (popularity is 0 until wired → songCount wins).
const POPULAR_SORT = "popularity:desc,songCount:desc";

// A page may fetch directly (act as its own container) while the wiring lives in exactly one place —
// this landing isn't duplicated. All presentation (states, grid, cards) is dumb `ui`.
export const HomePage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const recent = useRecentCharts(ROW_SIZE);
  const setlists = useBrowseSetlists({ pageSize: 256 });
  const artists = useBrowseArtists({ pageSize: ROW_SIZE, sort: POPULAR_SORT });
  const genres = useBrowseGenres({ pageSize: ROW_SIZE, sort: POPULAR_SORT });

  // Games = the non-community setlist parents (they carry curated cover art); take the first row's worth.
  const games = (setlists.data?.data ?? [])
    .filter((s) => s.series !== "community")
    .slice(0, ROW_SIZE);

  const seeAll = (path: string) => (
    <Button
      size="small"
      onClick={() => navigate(path)}
    >
      {t("home.seeAll")}
    </Button>
  );

  return (
    <Box sx={{ maxWidth: 1400, mx: "auto" }}>
      <BrowseRow
        title={t("home.recent")}
        loading={recent.isPending}
        error={recent.isError}
      >
        {recent.data?.data.map((chart) => (
          <MediaCard
            key={chart.chartId}
            title={chart.name}
            subtitle={chart.artist}
            imageUrl={chart.artUrl}
            onClick={() => navigate(`/songs/${encodeURIComponent(chart.songKey)}`)}
          />
        ))}
      </BrowseRow>

      <BrowseRow
        title={t("home.games")}
        action={seeAll("/setlists")}
        loading={setlists.isPending}
        error={setlists.isError}
      >
        {games.map((game) => (
          <MediaCard
            key={game.id}
            title={game.name}
            imageUrl={game.artUrl}
            aspectRatio={COVER_ASPECT}
            imageOnly
            onClick={() => navigate(`/setlists/${game.id}`)}
          />
        ))}
      </BrowseRow>

      <BrowseRow
        title={t("browse.popularArtists")}
        action={seeAll("/artists")}
        loading={artists.isPending}
        error={artists.isError}
      >
        {artists.data?.data.map((artist) => (
          <MediaCard
            key={artist.id}
            title={artist.name}
            subtitle={t("browse.songCount", { count: artist.songCount })}
            imageUrl={artist.imageUrl ?? artist.artUrl}
            onClick={() => navigate(`/artists/${artist.id}`)}
          />
        ))}
      </BrowseRow>

      <BrowseRow
        title={t("browse.genres")}
        action={seeAll("/genres")}
        loading={genres.isPending}
        error={genres.isError}
      >
        {genres.data?.data.map((genre) => (
          <MediaCard
            key={genre.id}
            title={genre.name}
            subtitle={t("browse.songCount", { count: genre.songCount })}
            imageUrl={genre.artUrl}
            onClick={() => navigate(`/genres/${genre.id}`)}
          />
        ))}
      </BrowseRow>
    </Box>
  );
};
