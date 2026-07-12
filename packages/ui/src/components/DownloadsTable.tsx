import CheckCircleIcon from "@mui/icons-material/CheckCircleRounded";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutlineRounded";
import {
  Box,
  Button,
  CircularProgress,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Stack,
  Typography,
} from "@mui/material";
import { useTranslation } from "react-i18next";

export type DownloadRowStatus = "downloading" | "done" | "error";

export interface DownloadTableRow {
  id: string;
  title: string;
  subtitle: string;
  status: DownloadRowStatus;
}

export interface DownloadsTableProps {
  rows: DownloadTableRow[];
  /** Remove the completed rows. */
  onClearSuccessful: () => void;
  /** Remove every settled row (done + failed). */
  onClearAll: () => void;
}

const StatusIcon = ({ status }: { status: DownloadRowStatus }) => {
  if (status === "downloading") return <CircularProgress size={18} />;
  if (status === "done") return <CheckCircleIcon color="success" />;
  return <ErrorOutlineIcon color="error" />;
};

/** The Downloads page list: one row per download attempt (title · artist/charter · status), with
 *  "clear successful" / "clear all" actions. Presentational — the page binds it to the download store. */
export const DownloadsTable = ({
  rows,
  onClearSuccessful,
  onClearAll,
}: DownloadsTableProps) => {
  const { t } = useTranslation();
  const hasDone = rows.some((r) => r.status === "done");
  const hasSettled = rows.some((r) => r.status !== "downloading");

  return (
    <Box>
      <Stack
        direction="row"
        spacing={1}
        sx={{ justifyContent: "flex-end", mb: 1 }}
      >
        <Button
          size="small"
          onClick={onClearSuccessful}
          disabled={!hasDone}
        >
          {t("download.clearSuccessful")}
        </Button>
        <Button
          size="small"
          color="error"
          onClick={onClearAll}
          disabled={!hasSettled}
        >
          {t("download.clearAll")}
        </Button>
      </Stack>

      {rows.length === 0 ? (
        <Typography
          color="text.secondary"
          sx={{ py: 4, textAlign: "center" }}
        >
          {t("download.empty")}
        </Typography>
      ) : (
        <List>
          {rows.map((row) => (
            <ListItem
              key={row.id}
              divider
            >
              <ListItemIcon sx={{ minWidth: 40 }}>
                <StatusIcon status={row.status} />
              </ListItemIcon>
              <ListItemText
                primary={row.title}
                secondary={row.subtitle}
                slotProps={{ primary: { noWrap: true }, secondary: { noWrap: true } }}
              />
              <Typography
                variant="caption"
                sx={{ color: "text.secondary", ml: 2, flexShrink: 0 }}
              >
                {t(`download.status.${row.status}`)}
              </Typography>
            </ListItem>
          ))}
        </List>
      )}
    </Box>
  );
};
