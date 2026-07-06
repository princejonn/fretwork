import { useAlbum, useAlbumSongs } from "@fretwork/api-client";
import { Breadcrumbs, BrowseRow, DetailHeader, MediaCard } from "@fretwork/ui";
import { Box } from "@mui/material";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router-dom";

export const AlbumDetailPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const id = useParams().albumId ?? "";
  const album = useAlbum(id);
  const songs = useAlbumSongs(id);

  const subtitle =
    album.data &&
    [album.data.year, t("browse.songCount", { count: album.data.songCount })]
      .filter(Boolean)
      .join(" · ");

  return (
    <Box sx={{ maxWidth: 1400, mx: "auto" }}>
      <Breadcrumbs
        items={[
          { label: t("nav.home"), path: "/" },
          { label: t("nav.artists"), path: "/artists" },
          // An album belongs to an artist, so the trail goes through them regardless of entry path.
          ...(album.data
            ? [{ label: album.data.artist, path: `/artists/${album.data.artistId}` }]
            : []),
          { label: album.data?.name ?? "" },
        ]}
        onNavigate={navigate}
      />

      <DetailHeader
        loading={album.isPending}
        title={album.data?.name}
        subtitle={subtitle || undefined}
        imageUrl={album.data?.artUrl}
      />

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
