import { useSetlist, useSetlistSongs } from "@fretwork/api-client";
import { BrowseRow, DetailHeader, MediaCard } from "@fretwork/ui";
import { Box } from "@mui/material";
import { useTranslation } from "react-i18next";
import { useParams } from "react-router-dom";

export const SetlistDetailPage = () => {
  const { t } = useTranslation();
  const id = useParams().setlistId ?? "";
  const setlist = useSetlist(id);
  const songs = useSetlistSongs(id);

  return (
    <Box sx={{ maxWidth: 1400, mx: "auto" }}>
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
        {songs.data?.data.map((song, index) => (
          <MediaCard
            key={song.songId ?? `${song.name}-${index}`}
            title={song.name}
            subtitle={song.artist}
            imageUrl={song.artUrl}
          />
        ))}
      </BrowseRow>
    </Box>
  );
};
