import { useConfig, useSong } from "@fretwork/api-client";
import {
  Breadcrumbs,
  ChartTable,
  DetailHeader,
  ListenSection,
  PreviewButton,
  pickPreviewUrl,
  type ChartTableRow,
} from "@fretwork/ui";
import { Avatar, Box, IconButton, Link, Typography } from "@mui/material";
import { Fragment, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router-dom";
import { browserDownloadService } from "../platform/browser-download-service";

export const SongDetailPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const songId = useParams().songId ?? "";
  const song = useSong(songId);
  const config = useConfig();
  const s = song.data;

  // instrument key → config entry (label + icon url), for the chart table's icons.
  const instrumentMap = useMemo(
    () => new Map((config.data?.instruments ?? []).map((i) => [i.key, i])),
    [config.data],
  );

  const chartRows: ChartTableRow[] = useMemo(
    () =>
      (s?.charts ?? []).map((chart) => ({
        id: chart.id,
        author: chart.authors.join(", ") || chart.variant,
        instruments: chart.instruments.map((i) => ({
          key: i.instrument,
          iconUrl: instrumentMap.get(i.instrument)?.iconUrl ?? null,
          label: instrumentMap.get(i.instrument)?.label ?? i.instrument,
        })),
        issues: chart.issues.map((iss) => ({
          code: iss.code,
          count: iss.count,
          severity: iss.severity,
        })),
      })),
    [s?.charts, instrumentMap],
  );

  const previewUrl = s ? pickPreviewUrl(s.links) : null;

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

  const downloadChart = (chartId: string) => {
    const chart = s?.charts.find((c) => c.id === chartId);
    if (chart) void browserDownloadService.download(chart.downloadUrl, `${s?.name}.sng`);
  };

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
            {previewUrl ? (
              <Box sx={{ mt: 2 }}>
                <PreviewButton
                  url={previewUrl}
                  size={56}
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
            {t("song.charts")} ({s.charts.length})
          </Typography>
          <ChartTable
            rows={chartRows}
            onDownload={downloadChart}
          />

          <ListenSection
            links={s.links}
            songLabel={s.name}
            showPreview={false}
          />
        </>
      )}
    </Box>
  );
};
