import {
  useGenre,
  useGenreAlbums,
  useGenreArtists,
  useGenreSongs,
} from "@fretwork/api-client";
import { Breadcrumbs, BrowseRow, DetailHeader, MediaCard } from "@fretwork/ui";
import { Box } from "@mui/material";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router-dom";
import { searchUrl } from "../search-url";

export const GenreDetailPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const id = useParams().genreId ?? "";
  const genre = useGenre(id);
  const artists = useGenreArtists(id);
  const albums = useGenreAlbums(id);
  const songs = useGenreSongs(id);

  return (
    <Box sx={{ maxWidth: 1400, mx: "auto" }}>
      <Breadcrumbs
        items={[
          { label: t("nav.home"), path: "/" },
          { label: t("nav.genres"), path: "/genres" },
          { label: genre.data?.name ?? "" },
        ]}
        onNavigate={navigate}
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
              navigate(searchUrl({ artist: artist.name, genre: genre.data?.name }))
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
      >
        {songs.data?.data.map((song) => (
          <MediaCard
            key={song.songKey}
            title={song.name}
            subtitle={song.artist}
            imageUrl={song.artUrl}
            onClick={() => navigate(`/songs/${encodeURIComponent(song.songKey)}`)}
          />
        ))}
      </BrowseRow>
    </Box>
  );
};
