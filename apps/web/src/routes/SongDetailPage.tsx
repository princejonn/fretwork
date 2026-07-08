import { useConfig, useSong } from "@fretwork/api-client";
import {
  Breadcrumbs,
  ChartTable,
  DetailHeader,
  ListenSection,
  PlayButton,
  useChartPlayer,
  usePlayer,
  type ChartTableRow,
} from "@fretwork/ui";
import { Avatar, Box, IconButton, Link, Typography } from "@mui/material";
import { Fragment, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router-dom";
import { buildChartRows } from "../utils/chart-rows";
import { useSettings } from "../hooks/use-settings";

export const SongDetailPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const songId = useParams().songId ?? "";
  const song = useSong(songId);
  const config = useConfig();
  const { settings } = useSettings();
  const player = usePlayer();
  const chartPlayer = useChartPlayer();
  const s = song.data;

  // instrument key → config entry (label + icon url), for the chart table's icons.
  const instrumentMap = useMemo(
    () => new Map((config.data?.instruments ?? []).map((i) => [i.key, i])),
    [config.data],
  );

  // Apply the user's settings: drop charts missing a *required* instrument, green-ring required
  // instruments + the top author, and pin the single chart we'd auto-download. See buildChartRows.
  const chartRows: ChartTableRow[] = useMemo(
    () => buildChartRows(s?.charts ?? [], settings, instrumentMap),
    [s?.charts, instrumentMap, settings],
  );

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
            {s.hasPreview ? (
              <Box sx={{ mt: 2 }}>
                <PlayButton
                  state={isPlaying ? player.state : "idle"}
                  progress={isPlaying ? player.progress : 0}
                  onToggle={() => player.play(songId)}
                  size={56}
                  label={
                    isPlaying && player.state === "playing"
                      ? t("listen.pause")
                      : t("listen.play")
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
            {t("song.charts")} ({chartRows.length}
            {chartRows.length !== s.charts.length ? ` / ${s.charts.length}` : ""})
          </Typography>
          {/* No action button on public web: download is Electron-only, Subscribe rides Phase 2
              (users). ChartTable + DownloadButton/SubscribeButton are ready — a desktop/authed
              container wires one when the capability exists. */}
          <ChartTable
            rows={chartRows}
            onWatch={(chartId, target) => chartPlayer.open(chartId, target)}
            watchLabel={t("player.watch")}
            viewLabel={t("player.view")}
          />

          <ListenSection
            links={s.links}
            songLabel={s.name}
          />
        </>
      )}
    </Box>
  );
};
