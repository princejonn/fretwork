import { useAlbum, useAlbumSongs } from "@fretwork/api-client";
import {
  Breadcrumbs,
  BrowseRow,
  DetailHeader,
  GRID_PAGE_MAX_WIDTH,
  SONG_CARD_MIN_WIDTH,
} from "@fretwork/ui";
import { Box } from "@mui/material";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router-dom";
import { useHistoryBack } from "../hooks/use-history-back";
import { useRequiredParams } from "../hooks/use-required-params";
import { BulkDownloadContainer } from "../containers/BulkDownloadContainer";
import { SongCardContainer } from "../containers/SongCardContainer";

export const AlbumDetailPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { goBack, canGoBack } = useHistoryBack();
  const id = useParams().albumId ?? "";
  const album = useAlbum(id);
  const required = useRequiredParams();
  const songs = useAlbumSongs(id, required);

  const subtitle =
    album.data &&
    [album.data.year, t("browse.songCount", { count: album.data.songCount })]
      .filter(Boolean)
      .join(" · ");

  return (
    <Box sx={{ maxWidth: GRID_PAGE_MAX_WIDTH, mx: "auto" }}>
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
        onBack={goBack}
        canGoBack={canGoBack}
      />

      <DetailHeader
        loading={album.isPending}
        title={album.data?.name}
        subtitle={subtitle || undefined}
        imageUrl={album.data?.artUrl}
      >
        {album.data ? (
          <BulkDownloadContainer
            kind="album"
            id={id}
          />
        ) : null}
      </DetailHeader>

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
