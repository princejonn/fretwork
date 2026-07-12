import { useLibrarySongs } from "@fretwork/api-client";
import {
  BrowseRow,
  GRID_PAGE_MAX_WIDTH,
  PaginationBar,
  SONG_CARD_MIN_WIDTH,
} from "@fretwork/ui";
import RefreshRoundedIcon from "@mui/icons-material/RefreshRounded";
import ReportProblemOutlinedIcon from "@mui/icons-material/ReportProblemOutlined";
import {
  Box,
  Button,
  CircularProgress,
  IconButton,
  LinearProgress,
  Stack,
  Typography,
} from "@mui/material";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { SongCardContainer } from "../containers/SongCardContainer";
import { useSettings } from "../hooks/use-settings";
import { useInstalledLibrary } from "../library/LibraryProvider";
import { usePlatform } from "../platform/platform-context";

const PAGE_SIZE_OPTIONS = [20, 40, 60, 80, 100, 120, 140, 160, 180, 200];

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
  const { entries, ownedSongIds, scanning, progress, error, rescan } =
    useInstalledLibrary();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE_OPTIONS[0]);

  const songIds = useMemo(() => [...ownedSongIds], [ownedSongIds]);
  const unmatchedCount = useMemo(
    () => entries.filter((e) => e.songId == null).length,
    [entries],
  );
  const songs = useLibrarySongs(songIds, page, pageSize);

  // Reset to page 1 when the owned set changes (a re-scan) or the page size changes.
  useEffect(() => setPage(1), [songIds, pageSize]);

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
      {libraryScanner && settings.libraryFolders.length > 0 ? (
        <IconButton
          aria-label={t("library.reload")}
          onClick={rescan}
          disabled={scanning}
        >
          <RefreshRoundedIcon />
        </IconButton>
      ) : null}
    </Stack>
  );

  // Not the desktop app → no scanner capability.
  if (!libraryScanner) {
    return (
      <Box sx={{ maxWidth: GRID_PAGE_MAX_WIDTH, mx: "auto" }}>
        {header}
        <Typography color="text.secondary">{t("library.desktopOnly")}</Typography>
      </Box>
    );
  }

  const totalPages = songs.data?.totalPages ?? 1;

  return (
    <Box sx={{ maxWidth: GRID_PAGE_MAX_WIDTH, mx: "auto" }}>
      {header}

      {settings.libraryFolders.length === 0 ? (
        <Typography color="text.secondary">{t("library.noFolders")}</Typography>
      ) : error && !scanning && songIds.length === 0 ? (
        <Stack
          spacing={1.5}
          sx={{ alignItems: "flex-start" }}
        >
          <Typography color="error">{t("library.error")}</Typography>
          <Button
            variant="outlined"
            startIcon={<RefreshRoundedIcon />}
            onClick={rescan}
          >
            {t("library.reload")}
          </Button>
        </Stack>
      ) : songIds.length === 0 && scanning ? (
        <Box
          sx={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 2,
            minHeight: "65vh",
            textAlign: "center",
          }}
        >
          <CircularProgress />
          <Typography color="text.secondary">
            {progress && progress.total > 0
              ? t("library.scanningCount", {
                  done: progress.done,
                  total: progress.total,
                })
              : t("library.scanning")}
          </Typography>
          <LinearProgress
            variant={progress && progress.total > 0 ? "determinate" : "indeterminate"}
            value={
              progress && progress.total > 0
                ? (progress.done / progress.total) * 100
                : undefined
            }
            sx={{ width: "90%" }}
          />
        </Box>
      ) : songIds.length === 0 ? (
        <Typography color="text.secondary">{t("library.empty")}</Typography>
      ) : (
        <>
          {/* Still scanning but songs are already showing — a slim bar tracks the rest coming in. */}
          {scanning ? (
            <LinearProgress
              variant={progress && progress.total > 0 ? "determinate" : "indeterminate"}
              value={
                progress && progress.total > 0
                  ? (progress.done / progress.total) * 100
                  : undefined
              }
              sx={{ mb: 2 }}
            />
          ) : null}
          <BrowseRow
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
                // Every song here is owned, so the "in library" badge would be noise — suppress it.
                inLibrary={false}
              />
            ))}
          </BrowseRow>
          <PaginationBar
            page={page}
            totalPages={totalPages}
            onChange={setPage}
            pageSize={pageSize}
            pageSizeOptions={PAGE_SIZE_OPTIONS}
            onPageSizeChange={setPageSize}
          />
        </>
      )}
    </Box>
  );
};
