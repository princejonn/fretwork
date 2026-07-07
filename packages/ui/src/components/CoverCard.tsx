import MusicNoteIcon from "@mui/icons-material/MusicNote";
import {
  Box,
  Card,
  CardActionArea,
  CardContent,
  CardMedia,
  Typography,
} from "@mui/material";

export interface CoverCardProps {
  title: string;
  subtitle?: string | null;
  /** Portrait game box art (`artUrl`). The game's name is on the art, so a present cover shows no
   *  caption; a missing cover falls back to a captioned placeholder so the tile stays identifiable. */
  imageUrl?: string | null;
  onClick?: () => void;
}

/** A game/DVD box-art tile — portrait (3:4), art-only when present (the name is on the cover). Used
 *  for the official-game setlists. Art comes from the proxy; the card never builds the URL. */
export const CoverCard = ({ title, subtitle, imageUrl, onClick }: CoverCardProps) => (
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
          sx={{ aspectRatio: "3 / 4" }}
        />
      ) : (
        <>
          <Box
            sx={{
              aspectRatio: "3 / 4",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              bgcolor: "action.hover",
              color: "text.disabled",
            }}
          >
            <MusicNoteIcon sx={{ fontSize: 48 }} />
          </Box>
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
        </>
      )}
    </CardActionArea>
  </Card>
);
