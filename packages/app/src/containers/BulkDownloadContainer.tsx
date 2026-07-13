import type { BulkCollectionKind } from "@fretwork/api-client";
import { BulkDownloadButton } from "@fretwork/ui";
import { Box } from "@mui/material";
import { useBulkDownload } from "../download/use-bulk-download";

/**
 * Connects bulk download for a collection (album / artist / setlist) to the button. Renders nothing
 * when the download capability is absent (web is browse-only), so pages can drop it in a
 * `DetailHeader` action slot unconditionally.
 */
export const BulkDownloadContainer = ({
  kind,
  id,
}: {
  kind: BulkCollectionKind;
  id: string;
}) => {
  const bulk = useBulkDownload(kind, id);
  if (!bulk.available) return null;
  return (
    <Box sx={{ mt: 2 }}>
      <BulkDownloadButton
        count={bulk.count}
        loading={bulk.loading}
        downloading={bulk.downloading}
        onDownload={bulk.start}
      />
    </Box>
  );
};
