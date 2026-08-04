import { useLibrarySongs } from "@fretwork/api-client";
import { LYRICS_ENABLED } from "@fretwork/platform";
import {
  BrowseRow,
  GRID_PAGE_MAX_WIDTH,
  LibraryFilterBar,
  PaginationBar,
  SONG_CARD_MIN_WIDTH,
  type LibraryFilter,
} from "@fretwork/ui";
import DeleteOutlinedIcon from "@mui/icons-material/DeleteOutlined";
import LyricsOutlinedIcon from "@mui/icons-material/LyricsOutlined";
import RefreshRoundedIcon from "@mui/icons-material/RefreshRounded";
import TimerOutlinedIcon from "@mui/icons-material/TimerOutlined";
import ReportProblemOutlinedIcon from "@mui/icons-material/ReportProblemOutlined";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  IconButton,
  LinearProgress,
  Snackbar,
  Stack,
  Typography,
} from "@mui/material";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { SongCardContainer } from "../containers/SongCardContainer";
import { useSettings } from "../hooks/use-settings";
import { useInstalledLibrary } from "../library/LibraryProvider";
import { useLibraryFilters } from "../library/use-library-filters";
import { useLibraryLyrics } from "../library/use-library-lyrics";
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
  // The active negative filter, or null for the default matched-song grid ("All").
  const [activeFilter, setActiveFilter] = useState<LibraryFilter | null>(null);

  const songIds = useMemo(() => [...ownedSongIds], [ownedSongIds]);
  const unmatchedCount = useMemo(
    () => entries.filter((e) => e.songId == null).length,
    [entries],
  );

  // Negative filters over the installed charts (client-side, pure) — "what did I install that my
  // settings say I wouldn't have picked?". Each bucket just NARROWS the same song grid to the songs
  // that own a failing chart (not a different view); the bar shows each bucket's song count.
  const filters = useLibraryFilters(entries, settings);
  const filteredSongIds = useMemo(() => {
    const distinct = (rows: typeof entries): string[] => [
      ...new Set(rows.map((e) => e.songId).filter((id): id is string => id != null)),
    ];
    return {
      required: distinct(filters.failsRequired),
      preferred: distinct(filters.failsPreferred),
      authors: distinct(filters.notByPreferredAuthor),
    };
  }, [filters]);

  // Which song ids feed the grid: all owned ("All"), or the active bucket's failing songs.
  const displaySongIds = activeFilter == null ? songIds : filteredSongIds[activeFilter];
  const songs = useLibrarySongs(displaySongIds, page, pageSize);

  // "Add lyrics to the charts I already own" — a library built elsewhere (or downloaded before the
  // feature existed) never went through the download-time injection.
  const lyrics = useLibraryLyrics();
  const [lyricsToast, setLyricsToast] = useState<string | null>(null);

  const onAddLyrics = async () => {
    const { changed, failed } = await lyrics.addLyrics();
    // The button only exists when we KNOW we can fix charts, so there's no "we have none" case left to
    // report here — only success, or a genuine failure.
    if (failed) setLyricsToast(t("library.lyricsFailed"));
    else setLyricsToast(t("library.lyricsAdded", { count: changed }));
  };

  // Re-write the lyrics we already added, at the CURRENT offset. This is how a bad offset is fixed:
  // LRC is timed to the commercial recording, so the words land seconds early until it's tuned.
  const onReapplyLyrics = async () => {
    const { changed, failed } = await lyrics.reapplyLyrics();
    if (failed) setLyricsToast(t("library.lyricsFailed"));
    else setLyricsToast(t("library.lyricsRetimed", { count: changed }));
  };

  const onRemoveLyrics = async () => {
    const { changed, failed } = await lyrics.removeLyrics();
    if (failed) setLyricsToast(t("library.lyricsFailed"));
    else setLyricsToast(t("library.lyricsRemoved", { count: changed }));
  };

  // Reset to page 1 when the owned set changes (a re-scan), the page size changes, or the active
  // filter switches (each bucket is a different, independently-paged list).
  useEffect(() => setPage(1), [songIds, pageSize, activeFilter]);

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
      {/* Shown ONLY when we can really do something: the host can inject, and the proxy has confirmed it
          holds usable lyrics for N of the charts you own that lack them. `fixable` is that confirmed
          count — never a count of charts we merely *might* be able to fix (LRCLIB covers ~41%, so that
          would routinely promise a fix we can't make). At zero, the button doesn't exist. */}
      {LYRICS_ENABLED && lyrics.available && lyrics.fixable > 0 ? (
        <Button
          size="small"
          startIcon={
            lyrics.busy ? <CircularProgress size={16} /> : <LyricsOutlinedIcon />
          }
          onClick={() => void onAddLyrics()}
          disabled={lyrics.busy || scanning}
        >
          {lyrics.busy
            ? t("library.addingLyrics")
            : t("library.addLyrics", { count: lyrics.fixable })}
        </Button>
      ) : null}
      {/* Lyrics WE added. They start out seconds early (LRC is timed to the commercial recording, not the
          chart's audio), so the loop is: set the offset in Settings → re-apply → listen → adjust. */}
      {LYRICS_ENABLED && lyrics.available && lyrics.injected > 0 ? (
        <>
          <Button
            size="small"
            startIcon={<TimerOutlinedIcon />}
            onClick={() => void onReapplyLyrics()}
            disabled={lyrics.busy || scanning}
          >
            {t("library.retimeLyrics", { count: lyrics.injected })}
          </Button>
          <Button
            size="small"
            color="warning"
            startIcon={<DeleteOutlinedIcon />}
            onClick={() => void onRemoveLyrics()}
            disabled={lyrics.busy || scanning}
          >
            {t("library.removeLyrics", { count: lyrics.injected })}
          </Button>
        </>
      ) : null}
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

  // The grid always pages server-side over `displaySongIds` (all owned, or the active bucket's songs).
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
          {/* Negative filters just narrow the SAME grid — "All" shows everything, a segment restricts
              it to the songs owning a chart that fails that slice of the user's settings. */}
          <Box sx={{ mb: 2 }}>
            <LibraryFilterBar
              active={activeFilter}
              counts={{
                required: filteredSongIds.required.length,
                preferred: filteredSongIds.preferred.length,
                authors: filteredSongIds.authors.length,
              }}
              onChange={setActiveFilter}
            />
          </Box>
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

      <Snackbar
        open={lyricsToast != null}
        autoHideDuration={6000}
        onClose={() => setLyricsToast(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        {lyricsToast ? (
          <Alert
            severity="info"
            variant="filled"
            onClose={() => setLyricsToast(null)}
          >
            {lyricsToast}
          </Alert>
        ) : undefined}
      </Snackbar>
    </Box>
  );
};
