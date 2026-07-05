import { useSetlist, useSetlistSongs } from "@fretwork/api-client";
import { Breadcrumbs, BrowseRow, DetailHeader, MediaCard } from "@fretwork/ui";
import { Box } from "@mui/material";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router-dom";

export const SetlistDetailPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const id = useParams().setlistId ?? "";
  const setlist = useSetlist(id);
  const songs = useSetlistSongs(id);

  return (
    <Box sx={{ maxWidth: 1400, mx: "auto" }}>
      <Breadcrumbs
        items={[
          { label: t("nav.home"), path: "/" },
          { label: t("nav.setlists"), path: "/setlists" },
          { label: setlist.data?.name ?? "" },
        ]}
        onNavigate={navigate}
      />

      <DetailHeader
        loading={setlist.isPending}
        title={setlist.data?.name}
        subtitle={
          setlist.data && t("browse.songCount", { count: setlist.data.songCount })
        }
        imageUrl={null}
      />

      <BrowseRow
        title={t("browse.songs")}
        loading={songs.isPending}
        error={songs.isError}
      >
        {songs.data?.data.map((song, index) => {
          const songKey = song.songKey; // null for setlist entries with no chart in our catalog
          return (
            <MediaCard
              key={song.songId ?? `${song.name}-${index}`}
              title={song.name}
              subtitle={song.artist}
              imageUrl={song.artUrl}
              onClick={
                songKey
                  ? () => navigate(`/songs/${encodeURIComponent(songKey)}`)
                  : undefined
              }
            />
          );
        })}
      </BrowseRow>
    </Box>
  );
};
