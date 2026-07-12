import { DownloadsTable } from "@fretwork/ui";
import { Box, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";
import { useDownload } from "../download/DownloadProvider";

/** The Downloads page — every download attempt this session with its status, + clear-successful /
 *  clear-all actions. Bound to the {@link useDownload} store. Reached from the top-bar button / the
 *  bottom status widget (both shown only while downloads are active or failed). */
export const DownloadsPage = () => {
  const { t } = useTranslation();
  const { items, clearSuccessful, clearAll } = useDownload();
  return (
    <Box sx={{ maxWidth: 1000, mx: "auto" }}>
      <Typography
        variant="h4"
        sx={{ fontWeight: 700, mb: 2 }}
      >
        {t("download.title")}
      </Typography>
      <DownloadsTable
        rows={items}
        onClearSuccessful={clearSuccessful}
        onClearAll={clearAll}
      />
    </Box>
  );
};
