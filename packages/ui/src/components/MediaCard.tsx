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
  /** Proxy-built square art URL (`artUrl`/`imageUrl`); null → a music-note placeholder. */
  imageUrl?: string | null;
  onClick?: () => void;
}

/** A square art-forward browse tile (artist / genre / album / song). Art on top, title + optional
 *  subtitle below; a placeholder when the proxy has no art. The URL always comes from the proxy —
 *  the card never builds it. (Game box art → `CoverCard`; coverless setlists → `CollageCard`.) */
export const MediaCard = ({ title, subtitle, imageUrl, onClick }: MediaCardProps) => (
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
          sx={{ aspectRatio: "1 / 1" }}
        />
      ) : (
        <Box
          sx={{
            aspectRatio: "1 / 1",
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
    </CardActionArea>
  </Card>
);
