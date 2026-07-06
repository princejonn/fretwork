import { useSong } from "@fretwork/api-client";
import { Breadcrumbs, DetailHeader, ListenSection } from "@fretwork/ui";
import DownloadIcon from "@mui/icons-material/Download";
import {
  Box,
  Button,
  Chip,
  List,
  ListItem,
  ListItemText,
  Stack,
  Typography,
} from "@mui/material";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router-dom";
import { browserDownloadService } from "../platform/browser-download-service";

export const SongDetailPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const songKey = useParams().songKey ?? "";
  const song = useSong(songKey);
  const s = song.data;

  return (
    <Box sx={{ maxWidth: 1000, mx: "auto" }}>
      <Breadcrumbs
        items={[{ label: t("nav.home"), path: "/" }, { label: s?.name ?? "" }]}
        onNavigate={navigate}
      />

      <DetailHeader
        loading={song.isPending}
        title={s?.name}
        subtitle={s?.year ?? undefined}
        imageUrl={s?.artUrl}
      >
        {s ? (
          // Ids from the proxy let each name link to its browse page → more songs there.
          <Stack
            direction="row"
            spacing={1}
            sx={{ mt: 1.5, flexWrap: "wrap", gap: 1 }}
          >
            <Chip
              label={s.artist}
              clickable
              onClick={() => navigate(`/artists/${s.artistId}`)}
            />
            {s.albumId && s.album ? (
              <Chip
                label={s.album}
                clickable
                onClick={() => navigate(`/albums/${s.albumId}`)}
              />
            ) : null}
            {s.genreId && s.genre ? (
              <Chip
                label={s.genre}
                clickable
                onClick={() => navigate(`/genres/${s.genreId}`)}
              />
            ) : null}
          </Stack>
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
          <List>
            {s.charts.map((chart) => (
              <ListItem
                key={chart.id}
                divider
                secondaryAction={
                  <Button
                    variant="contained"
                    size="small"
                    startIcon={<DownloadIcon />}
                    onClick={() =>
                      void browserDownloadService.download(
                        chart.downloadUrl,
                        `${s.name}.sng`,
                      )
                    }
                  >
                    {t("song.download")}
                  </Button>
                }
              >
                <ListItemText
                  primary={chart.authors.join(", ") || chart.variant}
                  secondary={
                    chart.instruments.map((i) => i.instrument).join(" · ") || undefined
                  }
                />
              </ListItem>
            ))}
          </List>

          <ListenSection
            links={s.links}
            songLabel={s.name}
          />
        </>
      )}
    </Box>
  );
};
