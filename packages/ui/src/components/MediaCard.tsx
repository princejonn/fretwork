import MusicNoteIcon from "@mui/icons-material/MusicNote";
import {
  Box,
  Card,
  CardActionArea,
  CardContent,
  CardMedia,
  Typography,
} from "@mui/material";

export interface MediaCardProps {
  title: string;
  subtitle?: string | null;
  /** Proxy-built art URL (`artUrl`/`imageUrl`); null → a placeholder tile. */
  imageUrl?: string | null;
  /** CSS aspect-ratio for the art (default square). Game setlists pass a portrait cover ratio. */
  aspectRatio?: string;
  /** Show just the cover, no caption — for game boxarts (the name is on the art). Falls back to the
   *  caption when there's no image, so the tile is still identifiable. */
  imageOnly?: boolean;
  onClick?: () => void;
}

/** An art-forward browse tile (artist / genre / album / song / game cover). Art on top (square by
 *  default; `aspectRatio` overrides), title + optional subtitle below; a placeholder when the proxy
 *  has no art. The image URL always comes from the proxy — the card never builds it. */
export const MediaCard = ({
  title,
  subtitle,
  imageUrl,
  aspectRatio = "1 / 1",
  imageOnly = false,
  onClick,
}: MediaCardProps) => (
  <Card
    elevation={0}
    sx={{ bgcolor: "background.paper", height: "100%" }}
  >
    <CardActionArea
      onClick={onClick}
      sx={{ height: "100%" }}
    >
      {imageUrl ? (
        <CardMedia
          component="img"
          image={imageUrl}
          alt={title}
          sx={{ aspectRatio }}
        />
      ) : (
        <Box
          sx={{
            aspectRatio,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            bgcolor: "action.hover",
            color: "text.disabled",
          }}
        >
          <MusicNoteIcon sx={{ fontSize: 48 }} />
        </Box>
      )}
      {imageOnly && imageUrl ? null : (
        <CardContent sx={{ py: 1.5 }}>
          <Typography
            variant="subtitle1"
            noWrap
            title={title}
            sx={{ fontWeight: 600 }}
          >
            {title}
          </Typography>
          {subtitle ? (
            <Typography
              variant="body2"
              color="text.secondary"
              noWrap
            >
              {subtitle}
            </Typography>
          ) : null}
        </CardContent>
      )}
    </CardActionArea>
  </Card>
);
