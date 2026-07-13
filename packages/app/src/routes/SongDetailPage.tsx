import { useConfig, useSong } from "@fretwork/api-client";
import { pickBestChart } from "@fretwork/platform";
import {
  Breadcrumbs,
  ChartTable,
  CollageCard,
  DetailHeader,
  ListenSection,
  SongActions,
  useChartPlayer,
  usePlayer,
} from "@fretwork/ui";
import { Avatar, Box, IconButton, Link, Typography } from "@mui/material";
import { Fragment, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router-dom";
import { buildChartRows } from "../utils/chart-rows";
import { useHistoryBack } from "../hooks/use-history-back";
import { useDownload } from "../download/DownloadProvider";
import { useSettings } from "../hooks/use-settings";
import { useInstalledLibrary } from "../library/LibraryProvider";

export const SongDetailPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { goBack, canGoBack } = useHistoryBack();
  const songId = useParams().songId ?? "";
  const song = useSong(songId);
  const config = useConfig();
  const { settings } = useSettings();
  const { isChartInstalled } = useInstalledLibrary();
  const download = useDownload();
  const player = usePlayer();
  const chartPlayer = useChartPlayer();
  const s = song.data;

  // instrument key → config entry (label + icon url), for the chart table's icons.
  const instrumentMap = useMemo(
    () => new Map((config.data?.instruments ?? []).map((i) => [i.key, i])),
    [config.data],
  );

  // Apply the user's settings: split charts into the visible ones (satisfy required) + the hidden ones
  // (dropped by the filter, shown behind a collapsible bar), green-ring required instruments + the top
  // author, and pin the single chart we'd auto-download. See buildChartRows.
  const chartRows = useMemo(
    () => buildChartRows(s?.charts ?? [], settings, instrumentMap, isChartInstalled),
    [s?.charts, instrumentMap, settings, isChartInstalled],
  );

  // The pinned chart (the auto-download pick) drives the header View button — the player then renders
  // its best previewable instrument. Hide View when the pick charts only vocals (no highway).
  const pinned = useMemo(
    () => (s ? pickBestChart(s.charts, settings) : null),
    [s, settings],
  );
  const canView = pinned?.instruments.some((i) => i.instrument !== "vocals") ?? false;

  // The header preview rides the app-wide player (so it also drives the MiniPlayer). The clip itself
  // is fetched by id from /songs/:id/preview — the page only needs the `hasPreview` flag.
  const isPlaying = player.current?.id === songId;

  // artist · album · genre · year — links where we have an id; year is plain text for now (no search
  // year facet yet). Interleaved with "·" separators.
  const crumbs = s
    ? [
        { label: s.artist, onClick: () => navigate(`/artists/${s.artistId}`) },
        s.albumId && s.album
          ? { label: s.album, onClick: () => navigate(`/albums/${s.albumId}`) }
          : null,
        s.genreId && s.genre
          ? { label: s.genre, onClick: () => navigate(`/genres/${s.genreId}`) }
          : null,
        s.year ? { label: s.year, onClick: undefined } : null,
      ].filter((c): c is { label: string; onClick?: () => void } => c != null)
    : [];

  return (
    <Box sx={{ maxWidth: 1000, mx: "auto" }}>
      <Breadcrumbs
        items={[
          { label: t("nav.home"), path: "/" },
          // A song belongs to an artist (and usually an album), so the trail walks through them.
          ...(s ? [{ label: s.artist, path: `/artists/${s.artistId}` }] : []),
          ...(s?.albumId && s.album
            ? [{ label: s.album, path: `/albums/${s.albumId}` }]
            : []),
          { label: s?.name ?? "" },
        ]}
        onNavigate={navigate}
        onBack={goBack}
        canGoBack={canGoBack}
      />

      <DetailHeader
        loading={song.isPending}
        title={s?.name}
        imageUrl={s?.artUrl}
        onImageClick={s?.albumId ? () => navigate(`/albums/${s.albumId}`) : undefined}
        imageOverlay={
          s ? (
            <IconButton
              onClick={() => navigate(`/artists/${s.artistId}`)}
              sx={{ p: 0 }}
              aria-label={s.artist}
            >
              <Avatar
                src={s.artistImageUrl ?? undefined}
                alt={s.artist}
                sx={{
                  width: 72,
                  height: 72,
                  border: 3,
                  borderColor: "background.paper",
                }}
              >
                {s.artist.charAt(0).toUpperCase()}
              </Avatar>
            </IconButton>
          ) : undefined
        }
      >
        {s ? (
          <>
            <Box
              sx={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                gap: 1,
                mt: 1,
              }}
            >
              {crumbs.map((c, i) => (
                <Fragment key={i}>
                  {i > 0 ? (
                    <Box
                      component="span"
                      sx={{ color: "text.secondary" }}
                    >
                      ·
                    </Box>
                  ) : null}
                  {c.onClick ? (
                    <Link
                      component="button"
                      underline="hover"
                      onClick={c.onClick}
                    >
                      {c.label}
                    </Link>
                  ) : (
                    <Box
                      component="span"
                      sx={{ color: "text.secondary" }}
                    >
                      {c.label}
                    </Box>
                  )}
                </Fragment>
              ))}
            </Box>
            {s.hasPreview || (canView && pinned) ? (
              <Box sx={{ mt: 2 }}>
                {/* Big chunky action buttons; the MiniPlayer shows now-playing + progress. Remind +
                    Subscribe are auth-gated (Phase 2) — prepared in the family + Storybook, but not
                    shown on public web yet; Download is Electron-only. */}
                <SongActions
                  onPreview={s.hasPreview ? () => player.play(songId) : undefined}
                  previewActive={isPlaying && player.state === "playing"}
                  previewLoading={isPlaying && player.state === "loading"}
                  onView={
                    canView && pinned ? () => chartPlayer.open(pinned.id) : undefined
                  }
                  onDownload={
                    // Hide once the pinned chart is in the library — nothing left to download.
                    download.available && pinned && !isChartInstalled(pinned)
                      ? () => void download.download(s, pinned)
                      : undefined
                  }
                />
              </Box>
            ) : null}
          </>
        ) : null}
      </DetailHeader>

      {s && (
        <>
          <Typography
            variant="h5"
            sx={{ fontWeight: 700, mb: 1 }}
          >
            {t("song.charts")} ({chartRows.rows.length}
            {chartRows.rows.length !== s.charts.length ? ` / ${s.charts.length}` : ""})
          </Typography>
          {/* No action button on public web: download is Electron-only, Subscribe rides Phase 2
              (users). ChartTable + DownloadButton/SubscribeButton are ready — a desktop/authed
              container wires one when the capability exists. Charts hidden by the required filter ride
              the collapsible "N hidden charts" bar inside ChartTable. */}
          <ChartTable
            rows={chartRows.rows}
            hidden={chartRows.hidden}
            onWatch={(chartId, target) => chartPlayer.open(chartId, target)}
            watchLabel={t("player.watch")}
            viewLabel={t("player.view")}
            onDownload={
              download.available
                ? (chartId) => {
                    const chart = s.charts.find((c) => c.id === chartId);
                    if (chart) void download.download(s, chart);
                  }
                : undefined
            }
          />

          <ListenSection
            links={s.links}
            songLabel={s.name}
          />

          {/* Setlists this song appears in — small collage cards linking to each setlist. Box-art
              setlists show their cover as a single tile; community/coverless ones show a top-song
              collage. */}
          {s.setlists.length > 0 ? (
            <Box sx={{ mt: 4 }}>
              <Typography
                variant="h5"
                sx={{ fontWeight: 700, mb: 1 }}
              >
                {t("song.inSetlists")}
              </Typography>
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)" },
                  gap: 1.5,
                }}
              >
                {s.setlists.map((sl) => (
                  <CollageCard
                    key={sl.id}
                    title={sl.name}
                    subtitle={t("browse.songCount", { count: sl.songCount })}
                    tiles={sl.artUrl ? [sl.artUrl] : sl.coverTiles}
                    onClick={() => navigate(`/setlists/${sl.id}`)}
                  />
                ))}
              </Box>
            </Box>
          ) : null}
        </>
      )}
    </Box>
  );
};
