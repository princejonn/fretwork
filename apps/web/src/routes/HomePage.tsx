import {
  useBrowseArtists,
  useBrowseGenres,
  useBrowseSetlists,
  useRecentCharts,
} from "@fretwork/api-client";
import { BrowseRow, CoverCard, MediaCard, SONG_CARD_COLUMNS } from "@fretwork/ui";
import { Box, Button } from "@mui/material";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { SongCardContainer } from "../containers/SongCardContainer";
import { useDownloadInstruments } from "../use-download-instruments";

const ROW_SIZE = 18;
// Home leads with the most-popular, then most-charted (popularity is 0 until wired → songCount wins).
const POPULAR_SORT = "popularity:desc,songCount:desc";

// A page may fetch directly (act as its own container) while the wiring lives in exactly one place —
// this landing isn't duplicated. All presentation (states, grid, cards) is dumb `ui`.
export const HomePage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const recent = useRecentCharts(ROW_SIZE);
  const dl = useDownloadInstruments();
  const setlists = useBrowseSetlists({ pageSize: 200 });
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
        columns={SONG_CARD_COLUMNS}
      >
        {recent.data?.data.map((chart) => (
          <SongCardContainer
            key={chart.chartId}
            id={chart.songId}
            title={chart.name}
            subtitle={chart.artist}
            imageUrl={chart.artUrl}
            instruments={dl(chart.charts)}
            hasPreview={chart.hasPreview}
            onOpen={() => navigate(`/songs/${chart.songId}`)}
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
          <CoverCard
            key={game.id}
            title={game.name}
            imageUrl={game.artUrl}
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
