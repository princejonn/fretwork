import { useBrowseSetlists, useSetlistSongs } from "@fretwork/api-client";
import type { SetlistSongItem } from "@fretwork/contract";
import { BrowseRow, PaginationBar, SONG_CARD_COLUMNS } from "@fretwork/ui";
import { Box, Typography } from "@mui/material";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { SongCardContainer } from "../containers/SongCardContainer";
import { useDownloadInstruments } from "../use-download-instruments";

const GRID_SIZE = 48;

// The festival catalog (its own menu item, kept out of /setlists). Shows songs, not setlist cards:
// "Today's Picks" is the rotating daily/free list; "All Songs" is the full jam-tracks list (paged).
export const FestivalPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const setlists = useBrowseSetlists({ category: "festival", pageSize: 200 });

  const items = setlists.data?.data ?? [];
  const daily = items.find((s) => s.role === "daily");
  // "All songs" = the main (largest, non-daily) festival setlist.
  const all = items
    .filter((s) => s.role !== "daily")
    .sort((a, b) => b.songCount - a.songCount)[0];

  const [page, setPage] = useState(1);
  const dailySongs = useSetlistSongs(daily?.id ?? "", 1, GRID_SIZE);
  const allSongs = useSetlistSongs(all?.id ?? "", page, GRID_SIZE);
  const dl = useDownloadInstruments();

  const songCard = (song: SetlistSongItem, index: number) => {
    const songId = song.songId; // null for a setlist entry with no chart in our catalog
    return (
      <SongCardContainer
        key={songId ?? `${song.name}-${index}`}
        id={songId ?? `${song.name}-${index}`}
        title={song.name}
        subtitle={[song.artist, song.album].filter(Boolean).join(" · ")}
        imageUrl={song.artUrl}
        instruments={dl(song.charts)}
        hasPreview={song.hasPreview}
        onOpen={songId ? () => navigate(`/songs/${songId}`) : undefined}
      />
    );
  };

  return (
    <Box sx={{ maxWidth: 1400, mx: "auto" }}>
      <Typography
        variant="h4"
        sx={{ mb: 4, fontWeight: 700 }}
      >
        {t("nav.festival")}
      </Typography>

      {setlists.isError ? (
        <BrowseRow error />
      ) : (
        <>
          {daily ? (
            <BrowseRow
              title={t("festival.todaysPicks")}
              loading={dailySongs.isPending}
              error={dailySongs.isError}
              columns={SONG_CARD_COLUMNS}
            >
              {dailySongs.data?.data.map(songCard)}
            </BrowseRow>
          ) : null}

          {all ? (
            <>
              <BrowseRow
                title={t("festival.allSongs")}
                loading={allSongs.isPending}
                error={allSongs.isError}
                columns={SONG_CARD_COLUMNS}
              >
                {allSongs.data?.data.map(songCard)}
              </BrowseRow>
              <PaginationBar
                page={page}
                totalPages={allSongs.data?.totalPages ?? 1}
                onChange={setPage}
              />
            </>
          ) : null}

          {setlists.isPending ? <BrowseRow loading /> : null}
        </>
      )}
    </Box>
  );
};
