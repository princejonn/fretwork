import DownloadIcon from "@mui/icons-material/Download";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutlineRounded";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import {
  Box,
  Button,
  ButtonBase,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Popover,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableRow,
  Typography,
} from "@mui/material";
import { useState, type MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import { InstrumentIcon } from "./InstrumentIcon";

export interface ChartTableInstrument {
  /** Instrument key (React key + fallback label). */
  key: string;
  /** Icon URL resolved from `/v1/config` (null → the label text). */
  iconUrl?: string | null;
  label: string;
}

type Severity = "error" | "warning" | "info";

export interface ChartTableIssue {
  /** Issue code — translated via `issue.<code>`, falling back to the raw code. */
  code: string;
  count: number;
  /** Curated severity from the API (`/config` issue codes / the chart-issue DTO). */
  severity: Severity;
}

export interface ChartTableRow {
  id: string;
  /** Pre-joined author credits (or the variant when a chart has none). */
  author: string;
  instruments: ChartTableInstrument[];
  issues: ChartTableIssue[];
}

export interface ChartTableProps {
  rows: ChartTableRow[];
  onDownload: (chartId: string) => void;
}

// Icon + colour per severity; `rank` orders the badges most-severe first.
const SEVERITY = {
  error: { rank: 0, color: "error.main", Icon: ErrorOutlineIcon },
  warning: { rank: 1, color: "warning.main", Icon: WarningAmberIcon },
  info: { rank: 2, color: "info.main", Icon: InfoOutlinedIcon },
} as const;

/** One chart's problems: an icon + count per severity level present (error/warning/info), click → a
 *  popover breaking every code down. Renders nothing when the chart is clean. */
const IssueCell = ({ issues }: { issues: ChartTableIssue[] }) => {
  const { t } = useTranslation();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);

  if (issues.length === 0) return null;

  // Total count per severity level, most-severe first.
  const totals = new Map<Severity, number>();
  for (const issue of issues) {
    totals.set(issue.severity, (totals.get(issue.severity) ?? 0) + issue.count);
  }
  const levels = [...totals.entries()].sort(
    ([a], [b]) => SEVERITY[a].rank - SEVERITY[b].rank,
  );

  return (
    <>
      <ButtonBase
        onClick={(e: MouseEvent<HTMLElement>) => setAnchor(e.currentTarget)}
        sx={{ borderRadius: 1, px: 0.5, py: 0.25 }}
      >
        <Stack
          direction="row"
          spacing={1}
          sx={{ alignItems: "center" }}
        >
          {levels.map(([sev, count]) => {
            const { color, Icon } = SEVERITY[sev];
            return (
              <Stack
                key={sev}
                direction="row"
                spacing={0.25}
                sx={{ alignItems: "center", color }}
              >
                <Icon fontSize="small" />
                <Typography
                  variant="body2"
                  sx={{ color, fontWeight: 600 }}
                >
                  {count}
                </Typography>
              </Stack>
            );
          })}
        </Stack>
      </ButtonBase>
      <Popover
        open={Boolean(anchor)}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
      >
        <List
          dense
          sx={{ minWidth: 240, maxWidth: 360 }}
        >
          {[...issues]
            .sort((a, b) => SEVERITY[a.severity].rank - SEVERITY[b.severity].rank)
            .map((issue) => {
              const { color, Icon } = SEVERITY[issue.severity];
              return (
                <ListItem
                  key={issue.code}
                  secondaryAction={<Typography variant="body2">{issue.count}</Typography>}
                >
                  <ListItemIcon sx={{ minWidth: 32, color }}>
                    <Icon fontSize="small" />
                  </ListItemIcon>
                  <ListItemText
                    primary={t(`issue.${issue.code}`, { defaultValue: issue.code })}
                  />
                </ListItem>
              );
            })}
        </List>
      </Popover>
    </>
  );
};

/** A song's charts as a compact table: instrument icons · author (flex) · problems (severity badges
 *  → popover) · download. Presentational — instruments/issues are resolved by the caller. */
export const ChartTable = ({ rows, onDownload }: ChartTableProps) => {
  const { t } = useTranslation();
  return (
    <Table size="small">
      <TableBody>
        {rows.map((row) => (
          <TableRow
            key={row.id}
            hover
          >
            <TableCell sx={{ width: "1%", whiteSpace: "nowrap" }}>
              <Stack
                direction="row"
                spacing={0.75}
                sx={{ alignItems: "center" }}
              >
                {row.instruments.map((inst) => (
                  <InstrumentIcon
                    key={inst.key}
                    iconUrl={inst.iconUrl}
                    label={inst.label}
                  />
                ))}
              </Stack>
            </TableCell>
            <TableCell sx={{ width: "100%" }}>
              <Typography
                variant="body2"
                sx={{ fontWeight: 600 }}
              >
                {row.author}
              </Typography>
            </TableCell>
            <TableCell sx={{ width: "1%", whiteSpace: "nowrap" }}>
              <Box sx={{ display: "flex", justifyContent: "flex-end" }}>
                <IssueCell issues={row.issues} />
              </Box>
            </TableCell>
            <TableCell
              align="right"
              sx={{ width: "1%", whiteSpace: "nowrap" }}
            >
              <Button
                variant="contained"
                size="small"
                startIcon={<DownloadIcon />}
                onClick={() => onDownload(row.id)}
              >
                {t("song.download", { defaultValue: "Download" })}
              </Button>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
};
