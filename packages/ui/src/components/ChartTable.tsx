import ErrorOutlineIcon from "@mui/icons-material/ErrorOutlineRounded";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import {
  Box,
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
import { Fragment, useState, type MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import { DifficultyBadge } from "./DifficultyBadge";
import { DownloadButton } from "./DownloadButton";
import { InstrumentDetailTable } from "./InstrumentDetailTable";
import { HIGHLIGHT_COLOR, InstrumentIcon, type HighlightKind } from "./InstrumentIcon";
import { SubscribeButton } from "./SubscribeButton";

export interface ChartTableInstrument {
  /** Instrument key (React key + fallback label). */
  key: string;
  /** Icon URL resolved from `/v1/config` (null → the label text). */
  iconUrl?: string | null;
  label: string;
  /** Ring the icon: `match` (green, required) / `preferred` (purple, on the user's list). */
  highlight?: HighlightKind;
  /** Charted difficulty tiers for this instrument (config keys) — the per-instrument popover. */
  difficulties?: string[];
  /** enchor `diff_*` intensity (0–6, null = unknown) — the per-instrument popover. */
  rating?: number | null;
}

export interface ChartTableAuthor {
  name: string;
  /** Colour the name: `match` (green, top-priority author) / `preferred` (purple, lower priority). */
  highlight?: HighlightKind;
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
  /** Author credits (or a single variant entry when a chart has none), each highlightable. */
  authors: ChartTableAuthor[];
  /** Pack/game the chart comes from (enchor source); null for a loose chart. Shown under the
   *  author so multiple charts by the same author (one per game) are distinguishable. */
  source?: string | null;
  instruments: ChartTableInstrument[];
  /** The chart's difficulty coverage (config keys, aggregated across its instruments) — a compact
   *  "EMHX" badge shown left of the problems cell. */
  difficulties?: string[];
  issues: ChartTableIssue[];
  /** The pinned chart: the single one we'd auto-download under the user's settings. Green download
   *  button + a pinned-row accent; the ChartTable lifts it into its "Pinned" section. */
  highlighted?: boolean;
}

export interface ChartTableProps {
  rows: ChartTableRow[];
  /** The chart's primary action button, chosen by platform/context: `download` (Electron) or
   *  `subscribe` (web, once users exist). Omit both → no button (current public web). If both are
   *  given, download wins (in Electron the download button also covers subscribe). */
  onDownload?: (chartId: string) => void;
  onSubscribe?: (chartId: string) => void;
}

// Icon + colour per severity; `rank` orders the badges most-severe first.
const SEVERITY = {
  error: { rank: 0, color: "error.main", Icon: ErrorOutlineIcon },
  warning: { rank: 1, color: "warning.main", Icon: WarningAmberIcon },
  info: { rank: 2, color: "info.main", Icon: InfoOutlinedIcon },
} as const;

/** A chart's instrument icons; click → a popover with each instrument's difficulty + intensity
 *  (instrument · difficulty · intensity table). */
const InstrumentCell = ({ instruments }: { instruments: ChartTableInstrument[] }) => {
  const { t } = useTranslation();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  if (instruments.length === 0) return null;
  return (
    <>
      <ButtonBase
        onClick={(e: MouseEvent<HTMLElement>) => setAnchor(e.currentTarget)}
        aria-label={t("song.instruments", {
          defaultValue: "Instrument difficulty and intensity",
        })}
        sx={{
          display: "flex",
          gap: 0.75,
          alignItems: "center",
          borderRadius: 1,
          p: 0.25,
        }}
      >
        {instruments.map((inst) => (
          <InstrumentIcon
            key={inst.key}
            iconUrl={inst.iconUrl}
            label={inst.label}
            highlight={inst.highlight}
          />
        ))}
      </ButtonBase>
      <Popover
        open={Boolean(anchor)}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
        transformOrigin={{ vertical: "top", horizontal: "left" }}
      >
        <InstrumentDetailTable instruments={instruments} />
      </Popover>
    </>
  );
};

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

/** One chart row. `highlighted` (a pinned stand-out chart) draws the green accent + download. The
 *  download button only renders when `onDownload` is provided (desktop); web is browse-only. */
const ChartRow = ({
  row,
  onDownload,
  onSubscribe,
}: {
  row: ChartTableRow;
  onDownload?: (chartId: string) => void;
  onSubscribe?: (chartId: string) => void;
}) => {
  return (
    <TableRow
      hover
      data-highlighted={row.highlighted || undefined}
      sx={
        row.highlighted
          ? {
              "& > td:first-of-type": {
                borderLeft: (theme) => `5px solid ${theme.palette.success.main}`,
              },
            }
          : undefined
      }
    >
      <TableCell sx={{ width: "1%", whiteSpace: "nowrap" }}>
        <InstrumentCell instruments={row.instruments} />
      </TableCell>
      <TableCell sx={{ width: "100%" }}>
        <Typography
          variant="body2"
          sx={{ fontWeight: 600 }}
        >
          {row.authors.map((author, i) => (
            <Fragment key={i}>
              {i > 0 ? ", " : null}
              <Box
                component="span"
                sx={{
                  color: author.highlight ? HIGHLIGHT_COLOR[author.highlight] : "inherit",
                }}
              >
                {author.name}
              </Box>
            </Fragment>
          ))}
        </Typography>
        {row.source ? (
          <Typography
            variant="caption"
            sx={{ color: "text.secondary", display: "block" }}
          >
            {row.source}
          </Typography>
        ) : null}
      </TableCell>
      <TableCell sx={{ width: "1%", whiteSpace: "nowrap" }}>
        {row.difficulties && row.difficulties.length > 0 ? (
          <DifficultyBadge difficulties={row.difficulties} />
        ) : null}
      </TableCell>
      <TableCell sx={{ width: "1%", whiteSpace: "nowrap" }}>
        <Box sx={{ display: "flex", justifyContent: "flex-end" }}>
          <IssueCell issues={row.issues} />
        </Box>
      </TableCell>
      {onDownload || onSubscribe ? (
        <TableCell
          align="right"
          sx={{ width: "1%", whiteSpace: "nowrap" }}
        >
          {onDownload ? (
            <DownloadButton
              onClick={() => onDownload(row.id)}
              color={row.highlighted ? "success" : "primary"}
            />
          ) : (
            <SubscribeButton
              onClick={() => onSubscribe!(row.id)}
              color={row.highlighted ? "success" : "primary"}
            />
          )}
        </TableCell>
      ) : null}
    </TableRow>
  );
};

/** A full-width caption row heading a chart group ("Pinned" / "All charts"). */
const SectionRow = ({ label }: { label: string }) => (
  <TableRow>
    <TableCell
      colSpan={5}
      sx={{ border: 0, pt: 2, pb: 0.5 }}
    >
      <Typography
        variant="overline"
        sx={{ color: "text.secondary", fontWeight: 700, letterSpacing: 1 }}
      >
        {label}
      </Typography>
    </TableCell>
  </TableRow>
);

/** A song's charts as a compact table: instrument icons · author (flex) · problems (severity badges
 *  → popover) · download. Presentational — instruments/issues are resolved by the caller. Any
 *  `highlighted` rows (the setlist-source match / top-author pick) group under a "Pinned" heading
 *  above the rest, so the stand-out chart to download is unmistakable. */
export const ChartTable = ({ rows, onDownload, onSubscribe }: ChartTableProps) => {
  const { t } = useTranslation();
  const pinned = rows.filter((r) => r.highlighted);
  const rest = rows.filter((r) => !r.highlighted);
  const renderRow = (row: ChartTableRow) => (
    <ChartRow
      key={row.id}
      row={row}
      onDownload={onDownload}
      onSubscribe={onSubscribe}
    />
  );

  return (
    <Table size="small">
      <TableBody>
        {pinned.length > 0 && (
          <>
            <SectionRow label={t("song.pinnedCharts", { defaultValue: "Pinned" })} />
            {pinned.map(renderRow)}
            {rest.length > 0 && (
              <SectionRow label={t("song.allCharts", { defaultValue: "All charts" })} />
            )}
          </>
        )}
        {rest.map(renderRow)}
      </TableBody>
    </Table>
  );
};
