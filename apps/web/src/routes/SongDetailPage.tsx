import { useSong } from "@fretwork/api-client";
import { Breadcrumbs, DetailHeader } from "@fretwork/ui";
import DownloadIcon from "@mui/icons-material/Download";
import {
  Box,
  Button,
  Chip,
  Divider,
  Link,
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

  const subtitle = s && [s.artist, s.album, s.year, s.genre].filter(Boolean).join(" · ");

  return (
    <Box sx={{ maxWidth: 1000, mx: "auto" }}>
      <Breadcrumbs
        items={[{ label: t("nav.home"), path: "/" }, { label: s?.name ?? "" }]}
        onNavigate={navigate}
      />

      <DetailHeader
        loading={song.isPending}
        title={s?.name}
        subtitle={subtitle || undefined}
        imageUrl={s?.artUrl}
      />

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

          {s.links.length > 0 && (
            <>
              <Divider sx={{ my: 3 }} />
              <Typography
                variant="h5"
                sx={{ fontWeight: 700, mb: 2 }}
              >
                {t("song.listen")}
              </Typography>
              <Stack
                direction="row"
                spacing={1}
                sx={{ flexWrap: "wrap", gap: 1 }}
              >
                {s.links.map((link) => (
                  <Chip
                    key={link.provider}
                    label={link.provider}
                    component={Link}
                    href={link.url}
                    target="_blank"
                    rel="noopener"
                    clickable
                  />
                ))}
              </Stack>
            </>
          )}
        </>
      )}
    </Box>
  );
};
