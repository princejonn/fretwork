import { useAlbum, useAlbumSongs } from "@fretwork/api-client";
import { Breadcrumbs, BrowseRow, DetailHeader, SONG_CARD_COLUMNS } from "@fretwork/ui";
import { Box } from "@mui/material";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router-dom";
import { SongCardContainer } from "../containers/SongCardContainer";
import { useDownloadInstruments } from "../use-download-instruments";

export const AlbumDetailPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const id = useParams().albumId ?? "";
  const album = useAlbum(id);
  const songs = useAlbumSongs(id);
  const dl = useDownloadInstruments();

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
        columns={SONG_CARD_COLUMNS}
      >
        {songs.data?.data.map((song) => (
          <SongCardContainer
            key={song.id}
            id={song.id}
            title={song.name}
            subtitle={[song.artist, song.album].filter(Boolean).join(" · ")}
            imageUrl={song.artUrl}
            instruments={dl(song.charts)}
            hasPreview={song.hasPreview}
            onOpen={() => navigate(`/songs/${song.id}`)}
          />
        ))}
      </BrowseRow>
    </Box>
  );
};
