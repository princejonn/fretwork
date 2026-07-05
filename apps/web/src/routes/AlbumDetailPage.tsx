import { useAlbum } from "@fretwork/api-client";
import { DetailHeader } from "@fretwork/ui";
import { Box } from "@mui/material";
import { useTranslation } from "react-i18next";
import { useParams } from "react-router-dom";

export const AlbumDetailPage = () => {
  const { t } = useTranslation();
  const id = useParams().albumId ?? "";
  const album = useAlbum(id);

  const subtitle =
    album.data &&
    [album.data.year, t("browse.songCount", { count: album.data.songCount })]
      .filter(Boolean)
      .join(" · ");

  return (
    <Box sx={{ maxWidth: 1400, mx: "auto" }}>
      <DetailHeader
        loading={album.isPending}
        title={album.data?.name}
        subtitle={subtitle || undefined}
        imageUrl={album.data?.artUrl}
      />
      {/* No album tracklist endpoint yet — header only for now. */}
    </Box>
  );
};
