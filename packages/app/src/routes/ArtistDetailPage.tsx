import {
  useArtist,
  useArtistAlbums,
  useArtistGenres,
  useArtistSongs,
} from "@fretwork/api-client";
import {
  Breadcrumbs,
  BrowseRow,
  DetailHeader,
  GRID_PAGE_MAX_WIDTH,
  MediaCard,
  PaginationBar,
  SONG_CARD_MIN_WIDTH,
} from "@fretwork/ui";
import { Box } from "@mui/material";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router-dom";
import { useHistoryBack } from "../hooks/use-history-back";
import { useRequiredParams } from "../hooks/use-required-params";
import { BulkDownloadContainer } from "../containers/BulkDownloadContainer";
import { SongCardContainer } from "../containers/SongCardContainer";
import { searchUrl } from "../utils/search-url";

export const ArtistDetailPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { goBack, canGoBack } = useHistoryBack();
  const id = useParams().artistId ?? "";
  const artist = useArtist(id);
  const required = useRequiredParams();
  const [page, setPage] = useState(1);
  const songs = useArtistSongs(id, required, page);
  const albums = useArtistAlbums(id, required);
  const genres = useArtistGenres(id, required);

  return (
    <Box sx={{ maxWidth: GRID_PAGE_MAX_WIDTH, mx: "auto" }}>
      <Breadcrumbs
        items={[
          { label: t("nav.home"), path: "/" },
          { label: t("nav.artists"), path: "/artists" },
          { label: artist.data?.name ?? "" },
        ]}
        onNavigate={navigate}
        onBack={goBack}
        canGoBack={canGoBack}
      />

      <DetailHeader
        loading={artist.isPending}
        title={artist.data?.name}
        subtitle={artist.data && t("browse.songCount", { count: artist.data.songCount })}
        imageUrl={artist.data?.imageUrl ?? artist.data?.artUrl}
      >
        {artist.data ? (
          <BulkDownloadContainer
            kind="artist"
            id={id}
          />
        ) : null}
      </DetailHeader>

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
        title={t("nav.genres")}
        loading={genres.isPending}
        error={genres.isError}
      >
        {genres.data?.data.map((genre) => (
          <MediaCard
            key={genre.id}
            title={genre.name}
            subtitle={t("browse.songCount", { count: genre.songCount })}
            imageUrl={genre.artUrl}
            // This artist's songs in that genre → filtered search (not the whole genre).
            onClick={() =>
              navigate(searchUrl({ artist: artist.data?.id, genre: genre.id }))
            }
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
            subtitle={song.album ?? undefined}
            imageUrl={song.artUrl}
            charts={song.charts}
            hasPreview={song.hasPreview}
            onOpen={() => navigate(`/songs/${song.id}`)}
          />
        ))}
      </BrowseRow>
      <PaginationBar
        page={page}
        totalPages={songs.data?.totalPages ?? 1}
        onChange={setPage}
      />
    </Box>
  );
};
