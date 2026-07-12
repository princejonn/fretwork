import {
  useGenre,
  useGenreAlbums,
  useGenreArtists,
  useGenreSongs,
} from "@fretwork/api-client";
import {
  Breadcrumbs,
  BrowseRow,
  DetailHeader,
  GRID_PAGE_MAX_WIDTH,
  MediaCard,
  SONG_CARD_MIN_WIDTH,
} from "@fretwork/ui";
import { Box } from "@mui/material";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router-dom";
import { useHistoryBack } from "../hooks/use-history-back";
import { useRequiredParams } from "../hooks/use-required-params";
import { SongCardContainer } from "../containers/SongCardContainer";
import { searchUrl } from "../utils/search-url";

export const GenreDetailPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { goBack, canGoBack } = useHistoryBack();
  const id = useParams().genreId ?? "";
  const genre = useGenre(id);
  const required = useRequiredParams();
  const artists = useGenreArtists(id, required);
  const albums = useGenreAlbums(id, required);
  const songs = useGenreSongs(id, required);

  return (
    <Box sx={{ maxWidth: GRID_PAGE_MAX_WIDTH, mx: "auto" }}>
      <Breadcrumbs
        items={[
          { label: t("nav.home"), path: "/" },
          { label: t("nav.genres"), path: "/genres" },
          { label: genre.data?.name ?? "" },
        ]}
        onNavigate={navigate}
        onBack={goBack}
        canGoBack={canGoBack}
      />

      <DetailHeader
        loading={genre.isPending}
        title={genre.data?.name}
        subtitle={genre.data && t("browse.songCount", { count: genre.data.songCount })}
        imageUrl={genre.data?.artUrl}
      />

      <BrowseRow
        title={t("nav.artists")}
        loading={artists.isPending}
        error={artists.isError}
      >
        {artists.data?.data.map((artist) => (
          <MediaCard
            key={artist.id}
            title={artist.name}
            subtitle={t("browse.songCount", { count: artist.songCount })}
            imageUrl={artist.imageUrl ?? artist.artUrl}
            // In a genre, an artist means "this artist's songs in this genre" → filtered search.
            onClick={() =>
              navigate(searchUrl({ artist: artist.id, genre: genre.data?.id }))
            }
          />
        ))}
      </BrowseRow>

      <BrowseRow
        title={t("nav.albums")}
        loading={albums.isPending}
        error={albums.isError}
      >
        {albums.data?.data.map((album) => (
          <MediaCard
            key={album.id}
            title={album.name}
            subtitle={t("browse.songCount", { count: album.songCount })}
            imageUrl={album.artUrl}
            onClick={() => navigate(`/albums/${album.id}`)}
          />
        ))}
      </BrowseRow>

      <BrowseRow
        title={t("browse.songs")}
        loading={songs.isPending}
        error={songs.isError}
        minColWidth={SONG_CARD_MIN_WIDTH}
      >
        {songs.data?.data.map((song) => (
          <SongCardContainer
            key={song.id}
            id={song.id}
            title={song.name}
            subtitle={[song.artist, song.album].filter(Boolean).join(" · ")}
            imageUrl={song.artUrl}
            charts={song.charts}
            hasPreview={song.hasPreview}
            onOpen={() => navigate(`/songs/${song.id}`)}
          />
        ))}
      </BrowseRow>
    </Box>
  );
};
