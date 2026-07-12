import { useLibrarySongs } from "@fretwork/api-client";
import { BrowseRow, PaginationBar, SONG_CARD_COLUMNS } from "@fretwork/ui";
import ReportProblemOutlinedIcon from "@mui/icons-material/ReportProblemOutlined";
import { Box, Button, CircularProgress, Stack, Typography } from "@mui/material";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { SongCardContainer } from "../containers/SongCardContainer";
import { useSettings } from "../hooks/use-settings";
import { useInstalledLibrary } from "../library/LibraryProvider";
import { usePlatform } from "../platform/platform-context";

const PAGE_SIZE = 60;

/**
 * The desktop Library — a grid of the songs the user owns locally (resolved from the scan via
 * `LibraryProvider`), rendered with the same `SongCard` grid as browse, so it's consistent + ready for
 * the Phase-2 web version (subscriptions are songs too). Desktop-only: web has no `libraryScanner`.
 * Charts that didn't match the catalog have no song to show here — they live on a separate
 * `/library/unmatched` page, reached from a counter shown only when there are any.
 */
export const LibraryPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { libraryScanner } = usePlatform();
  const { settings } = useSettings();
  const { entries, ownedSongIds, scanning } = useInstalledLibrary();
  const [page, setPage] = useState(1);

  const songIds = useMemo(() => [...ownedSongIds], [ownedSongIds]);
  const unmatchedCount = useMemo(
    () => entries.filter((e) => e.songId == null).length,
    [entries],
  );
  const songs = useLibrarySongs(songIds, page, PAGE_SIZE);

  // Reset to page 1 whenever the owned set changes (a re-scan).
  useEffect(() => setPage(1), [songIds]);

  const header = (
    <Stack
      direction="row"
      sx={{ alignItems: "center", gap: 1.5, mb: 2, flexWrap: "wrap" }}
    >
      <Typography
        variant="h4"
        sx={{ fontWeight: 700 }}
      >
        {t("library.title")}
      </Typography>
      {scanning ? <CircularProgress size={20} /> : null}
      {songIds.length > 0 ? (
        <Typography color="text.secondary">
          {t("browse.songCount", { count: songIds.length })}
        </Typography>
      ) : null}
      <Box sx={{ flexGrow: 1 }} />
      {unmatchedCount > 0 ? (
        <Button
          size="small"
          color="warning"
          startIcon={<ReportProblemOutlinedIcon />}
          onClick={() => navigate("/library/unmatched")}
        >
          {t("library.unmatchedCount", { count: unmatchedCount })}
        </Button>
      ) : null}
    </Stack>
  );

  // Not the desktop app → no scanner capability.
  if (!libraryScanner) {
    return (
      <Box sx={{ maxWidth: 1400, mx: "auto" }}>
        {header}
        <Typography color="text.secondary">{t("library.desktopOnly")}</Typography>
      </Box>
    );
  }

  const totalPages = songs.data?.totalPages ?? 1;

  return (
    <Box sx={{ maxWidth: 1400, mx: "auto" }}>
      {header}

      {settings.libraryFolders.length === 0 ? (
        <Typography color="text.secondary">{t("library.noFolders")}</Typography>
      ) : songIds.length === 0 && scanning ? (
        <Typography color="text.secondary">{t("library.scanning")}</Typography>
      ) : songIds.length === 0 ? (
        <Typography color="text.secondary">{t("library.empty")}</Typography>
      ) : (
        <>
          <BrowseRow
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
                charts={song.charts}
                hasPreview={song.hasPreview}
                onOpen={() => navigate(`/songs/${song.id}`)}
                // Every song here is owned, so the "in library" badge would be noise — suppress it.
                inLibrary={false}
              />
            ))}
          </BrowseRow>
          <PaginationBar
            page={page}
            totalPages={totalPages}
            onChange={setPage}
          />
        </>
      )}
    </Box>
  );
};
