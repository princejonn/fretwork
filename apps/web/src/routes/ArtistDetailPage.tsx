import { useArtist, useArtistAlbums, useArtistGenres } from "@fretwork/api-client";
import { Breadcrumbs, BrowseRow, DetailHeader, MediaCard } from "@fretwork/ui";
import { Box } from "@mui/material";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router-dom";

export const ArtistDetailPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const id = useParams().artistId ?? "";
  const artist = useArtist(id);
  const albums = useArtistAlbums(id);
  const genres = useArtistGenres(id);

  return (
    <Box sx={{ maxWidth: 1400, mx: "auto" }}>
      <Breadcrumbs
        items={[
          { label: t("nav.home"), path: "/" },
          { label: t("nav.artists"), path: "/artists" },
          { label: artist.data?.name ?? "" },
        ]}
        onNavigate={navigate}
      />

      <DetailHeader
        loading={artist.isPending}
        title={artist.data?.name}
        subtitle={artist.data && t("browse.songCount", { count: artist.data.songCount })}
        imageUrl={artist.data?.imageUrl ?? artist.data?.artUrl}
      />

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
            onClick={() => navigate(`/genres/${genre.id}`)}
          />
        ))}
      </BrowseRow>
    </Box>
  );
};
