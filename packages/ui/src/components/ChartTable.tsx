import DownloadDoneRoundedIcon from "@mui/icons-material/DownloadDoneRounded";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutlineRounded";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import SmartDisplayOutlinedIcon from "@mui/icons-material/SmartDisplayOutlined";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import {
  Box,
  ButtonBase,
  Collapse,
  IconButton,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Popover,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableRow,
  Tooltip,
  Typography,
  useMediaQuery,
} from "@mui/material";
import { useTheme } from "@mui/material/styles";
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
  /** This exact chart is already in the local library (desktop scan) — shows an "installed" badge. */
  installed?: boolean;
}

export interface ChartTableProps {
  rows: ChartTableRow[];
  /** Charts the required filter hid — rendered behind a collapsible "N hidden charts" bar below the
   *  table, so nothing is lost when a chart doesn't match your settings. Never pinned. */
  hidden?: ChartTableRow[];
  /** The chart's primary action button, chosen by platform/context: `download` (Electron) or
   *  `subscribe` (web, once users exist). Omit both → no button (current public web). If both are
   *  given, download wins (in Electron the download button also covers subscribe). */
  onDownload?: (chartId: string) => void;
  onSubscribe?: (chartId: string) => void;
  /** Open the chart-preview player for a chart ("Watch"). Shown per row when provided (public web).
   *  `target` renders a specific instrument (the intensity popover's per-instrument view); omit it
   *  for the settings-picked default. */
  onWatch?: (
    chartId: string,
    target?: { instrument: string; difficulty?: string },
  ) => void;
  watchLabel?: string;
  /** Label for the per-instrument "view" button in the intensity popover. */
  viewLabel?: string;
}

// Icon + colour per severity; `rank` orders the badges most-severe first.
const SEVERITY = {
  error: { rank: 0, color: "error.main", Icon: ErrorOutlineIcon },
  warning: { rank: 1, color: "warning.main", Icon: WarningAmberIcon },
  info: { rank: 2, color: "info.main", Icon: InfoOutlinedIcon },
} as const;

/** A chart's instrument icons; click → a popover with each instrument's difficulty + intensity
 *  (instrument · difficulty · intensity table). `wrap` lets the icon row flow onto multiple lines
 *  (the stacked phone layout) instead of a fixed single row. */
const InstrumentCell = ({
  instruments,
  wrap = false,
  chartId,
  onWatch,
  viewLabel,
}: {
  instruments: ChartTableInstrument[];
  wrap?: boolean;
  chartId: string;
  onWatch?: (
    chartId: string,
    target?: { instrument: string; difficulty?: string },
  ) => void;
  viewLabel?: string;
}) => {
  const { t } = useTranslation();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  if (instruments.length === 0) return null;
  return (
    <>
      <ButtonBase
        onClick={(e: MouseEvent<HTMLElement>) => setAnchor(e.currentTarget)}
        aria-label={t("song.instruments")}
        sx={{
          display: "flex",
          flexWrap: wrap ? "wrap" : "nowrap",
          maxWidth: "100%", // so a wrapping row reflows within its column, not past it
          gap: 0.75,
          alignItems: "center",
          justifyContent: "flex-start",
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
        <InstrumentDetailTable
          instruments={instruments}
          onView={onWatch ? (instrument) => onWatch(chartId, { instrument }) : undefined}
          viewLabel={viewLabel}
        />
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

/** A small "already in your library" badge (green done-tick) for a chart the local scan matched.
 *  Renders nothing when the chart isn't installed. Shared by the table row + the stacked card. */
const InstalledBadge = ({ installed }: { installed?: boolean }) => {
  const { t } = useTranslation();
  if (!installed) return null;
  return (
    <Tooltip title={t("song.installed")}>
      <DownloadDoneRoundedIcon
        color="success"
        fontSize="small"
        sx={{ verticalAlign: "middle" }}
      />
    </Tooltip>
  );
};

/** A chart's author credits, comma-joined, each name highlightable (top-priority green / preferred
 *  purple). Shared by the table row and the stacked card. */
const AuthorNames = ({ authors }: { authors: ChartTableAuthor[] }) => (
  <>
    {authors.map((author, i) => (
      <Fragment key={i}>
        {i > 0 ? ", " : null}
        <Box
          component="span"
          sx={{ color: author.highlight ? HIGHLIGHT_COLOR[author.highlight] : "inherit" }}
        >
          {author.name}
        </Box>
      </Fragment>
    ))}
  </>
);

/** "Watch" — opens the chart-preview player for this chart. Rendered per row when `onWatch` is set
 *  (public web); available regardless of download/subscribe. */
const WatchButton = ({
  chartId,
  onWatch,
  label,
}: {
  chartId: string;
  onWatch: (chartId: string) => void;
  label?: string;
}) => (
  <IconButton
    size="small"
    color="primary"
    onClick={() => onWatch(chartId)}
    aria-label={label}
  >
    <SmartDisplayOutlinedIcon fontSize="small" />
  </IconButton>
);

/** The row/card's primary action, chosen by the caller's capabilities: download (Electron) wins over
 *  subscribe (web, Phase 2); neither given → nothing (current public web). */
const ChartAction = ({
  row,
  onDownload,
  onSubscribe,
}: {
  row: ChartTableRow;
  onDownload?: (chartId: string) => void;
  onSubscribe?: (chartId: string) => void;
}) => {
  if (!onDownload && !onSubscribe) return null;
  // Already in the local library → the installed badge stands in for the download/subscribe button,
  // in the same action slot (not beside the author).
  if (row.installed) return <InstalledBadge installed />;
  return onDownload ? (
    <DownloadButton
      onClick={() => onDownload(row.id)}
      size="small"
    />
  ) : (
    <SubscribeButton
      onClick={() => onSubscribe!(row.id)}
      size="small"
    />
  );
};

/** One chart row. `highlighted` (a pinned stand-out chart) draws the green accent + download. The
 *  download button only renders when `onDownload` is provided (desktop); web is browse-only. */
const ChartRow = ({
  row,
  onWatch,
  watchLabel,
  viewLabel,
  onDownload,
  onSubscribe,
}: {
  row: ChartTableRow;
  onWatch?: (
    chartId: string,
    target?: { instrument: string; difficulty?: string },
  ) => void;
  watchLabel?: string;
  viewLabel?: string;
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
        <InstrumentCell
          instruments={row.instruments}
          chartId={row.id}
          onWatch={onWatch}
          viewLabel={viewLabel}
        />
      </TableCell>
      <TableCell sx={{ width: "100%" }}>
        <Typography
          variant="body2"
          sx={{ fontWeight: 600 }}
        >
          <AuthorNames authors={row.authors} />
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
      {onWatch ? (
        <TableCell
          align="right"
          sx={{ width: "1%", whiteSpace: "nowrap" }}
        >
          <WatchButton
            chartId={row.id}
            onWatch={onWatch}
            label={watchLabel}
          />
        </TableCell>
      ) : null}
      {onDownload || onSubscribe ? (
        <TableCell
          align="right"
          sx={{ width: "1%", whiteSpace: "nowrap" }}
        >
          <ChartAction
            row={row}
            onDownload={onDownload}
            onSubscribe={onSubscribe}
          />
        </TableCell>
      ) : null}
    </TableRow>
  );
};

/** One chart as a stacked CARD — the phone layout (narrow screens can't fit the 5-column table).
 *  Icons wrap, author + source stack, and the difficulty badge / problems / action sit on a footer
 *  row. `highlighted` draws the same green pinned accent as the table row. */
const ChartCard = ({
  row,
  onWatch,
  watchLabel,
  viewLabel,
  onDownload,
  onSubscribe,
}: {
  row: ChartTableRow;
  onWatch?: (
    chartId: string,
    target?: { instrument: string; difficulty?: string },
  ) => void;
  watchLabel?: string;
  viewLabel?: string;
  onDownload?: (chartId: string) => void;
  onSubscribe?: (chartId: string) => void;
}) => (
  <Box
    data-highlighted={row.highlighted || undefined}
    sx={{
      // A squared list item on mobile (rounded corners / a boxed border don't read on a full-width
      // phone list): no box border, only the pinned chart's thick green left accent. The transparent
      // 5px border on the rest keeps every card's content left-aligned regardless of pin state.
      p: 1.5,
      borderLeft: (theme) =>
        `5px solid ${row.highlighted ? theme.palette.success.main : "transparent"}`,
    }}
  >
    {/* Header: instruments are the malleable middle (wrap within their space); the action stays
        pinned top-right. */}
    <Stack
      direction="row"
      sx={{ alignItems: "flex-start", gap: 1 }}
    >
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <InstrumentCell
          instruments={row.instruments}
          wrap
          chartId={row.id}
          onWatch={onWatch}
          viewLabel={viewLabel}
        />
      </Box>
      <Stack
        direction="row"
        spacing={0.5}
        sx={{ flexShrink: 0, alignItems: "center" }}
      >
        {onWatch ? (
          <WatchButton
            chartId={row.id}
            onWatch={onWatch}
            label={watchLabel}
          />
        ) : null}
        <ChartAction
          row={row}
          onDownload={onDownload}
          onSubscribe={onSubscribe}
        />
      </Stack>
    </Stack>
    <Typography
      variant="body2"
      sx={{ fontWeight: 600, mt: 1 }}
    >
      <AuthorNames authors={row.authors} />
    </Typography>
    {row.source ? (
      <Typography
        variant="caption"
        sx={{ color: "text.secondary", display: "block" }}
      >
        {row.source}
      </Typography>
    ) : null}
    {/* Footer: difficulty stays left, problems stay right (as in the desktop table's issues cell). */}
    {(row.difficulties && row.difficulties.length > 0) || row.issues.length > 0 ? (
      <Stack
        direction="row"
        sx={{ mt: 1, alignItems: "center", gap: 1.5 }}
      >
        {row.difficulties && row.difficulties.length > 0 ? (
          <DifficultyBadge difficulties={row.difficulties} />
        ) : null}
        <Box sx={{ ml: "auto" }}>
          <IssueCell issues={row.issues} />
        </Box>
      </Stack>
    ) : null}
  </Box>
);

/** The caption heading a chart group ("Downloaded" / "Pinned" / "All charts"). */
const SectionLabel = ({ label }: { label: string }) => (
  <Typography
    variant="overline"
    sx={{ color: "text.secondary", fontWeight: 700, letterSpacing: 1 }}
  >
    {label}
  </Typography>
);

/** A full-width caption row heading a chart group in the table layout. */
const SectionRow = ({ label }: { label: string }) => (
  <TableRow>
    <TableCell
      colSpan={6}
      sx={{ border: 0, pt: 2, pb: 0.5 }}
    >
      <SectionLabel label={label} />
    </TableCell>
  </TableRow>
);

/** A song's charts: instrument icons · author (flex) · difficulty · problems (severity badges →
 *  popover) · download. Presentational — instruments/issues are resolved by the caller. The visible
 *  rows group into three sections, top to bottom: **Downloaded** (`installed` — charts already in the
 *  local library), **Pinned** (`highlighted` — the auto-download pick), then **All charts** (the
 *  rest), so both the owned charts and the stand-out chart to download are unmistakable. Below them
 *  sits the collapsed "N hidden charts" bar.
 *
 *  Responsive: the five-column table can't fit a phone, so below `sm` it renders as a stacked list of
 *  cards instead (icons wrap, fields stack). At `sm`+ it's the table, wrapped in a `TableContainer`
 *  so a very wide row scrolls the table rather than the whole page. */
export const ChartTable = ({
  rows,
  hidden = [],
  onWatch,
  watchLabel,
  viewLabel,
  onDownload,
  onSubscribe,
}: ChartTableProps) => {
  const { t } = useTranslation();
  const theme = useTheme();
  const stacked = useMediaQuery(theme.breakpoints.down("sm"));
  const [showHidden, setShowHidden] = useState(false);
  // Three visible sections, priority Downloaded > Pinned > All ("Downloaded wins"). `highlighted` is
  // already suppressed on installed rows upstream, so an owned best-pick lands only in Downloaded.
  const downloaded = rows.filter((r) => r.installed);
  const pinned = rows.filter((r) => r.highlighted);
  const rest = rows.filter((r) => !r.installed && !r.highlighted);

  const renderCard = (row: ChartTableRow) => (
    <ChartCard
      key={row.id}
      row={row}
      onWatch={onWatch}
      watchLabel={watchLabel}
      viewLabel={viewLabel}
      onDownload={onDownload}
      onSubscribe={onSubscribe}
    />
  );
  const renderRow = (row: ChartTableRow) => (
    <ChartRow
      key={row.id}
      row={row}
      onWatch={onWatch}
      watchLabel={watchLabel}
      viewLabel={viewLabel}
      onDownload={onDownload}
      onSubscribe={onSubscribe}
    />
  );
  // A flat (ungrouped) list of rows in the active layout — used for the hidden set.
  const renderList = (list: ChartTableRow[]) =>
    stacked ? (
      <Stack spacing={1}>{list.map(renderCard)}</Stack>
    ) : (
      <TableContainer>
        <Table size="small">
          <TableBody>{list.map(renderRow)}</TableBody>
        </Table>
      </TableContainer>
    );

  // A section caption in the stacked layout — `lead` adds top padding when it follows another
  // section (the first visible section rides the Stack's own spacing, like the old pinned label).
  const sectionLabel = (label: string, lead: boolean) =>
    lead ? (
      <Box sx={{ pt: 1 }}>
        <SectionLabel label={label} />
      </Box>
    ) : (
      <SectionLabel label={label} />
    );
  // Whether any section precedes "All charts" — when none do (web, or one non-owned chart) the rest
  // renders as a plain unlabelled list, exactly as before Downloaded/Pinned existed.
  const hasLead = downloaded.length > 0 || pinned.length > 0;

  const main = stacked ? (
    <Stack spacing={1}>
      {downloaded.length > 0 && (
        <>
          {sectionLabel(t("song.downloadedCharts"), false)}
          {downloaded.map(renderCard)}
        </>
      )}
      {pinned.length > 0 && (
        <>
          {sectionLabel(t("song.pinnedCharts"), downloaded.length > 0)}
          {pinned.map(renderCard)}
        </>
      )}
      {rest.length > 0 && hasLead && sectionLabel(t("song.allCharts"), true)}
      {rest.map(renderCard)}
    </Stack>
  ) : (
    <TableContainer>
      <Table size="small">
        <TableBody>
          {downloaded.length > 0 && (
            <>
              <SectionRow label={t("song.downloadedCharts")} />
              {downloaded.map(renderRow)}
            </>
          )}
          {pinned.length > 0 && (
            <>
              <SectionRow label={t("song.pinnedCharts")} />
              {pinned.map(renderRow)}
            </>
          )}
          {rest.length > 0 && hasLead && <SectionRow label={t("song.allCharts")} />}
          {rest.map(renderRow)}
        </TableBody>
      </Table>
    </TableContainer>
  );

  return (
    <Box>
      {main}
      {hidden.length > 0 && (
        <Box sx={{ mt: 1.5 }}>
          <ButtonBase
            onClick={() => setShowHidden((v) => !v)}
            aria-expanded={showHidden}
            aria-controls="chart-table-hidden"
            sx={{ gap: 0.5, py: 1, color: "text.secondary", fontWeight: 600 }}
          >
            <ExpandMoreIcon
              fontSize="small"
              sx={{
                transform: showHidden ? "rotate(180deg)" : "none",
                transition: (th) => th.transitions.create("transform"),
              }}
            />
            {t("song.hiddenCharts", { count: hidden.length })}
          </ButtonBase>
          {/* unmountOnExit so the collapsed hidden rows' buttons aren't left in the tab order. */}
          <Collapse
            in={showHidden}
            id="chart-table-hidden"
            unmountOnExit
          >
            {/* Hidden charts are never the pin — strip any stray `highlighted` so the prop contract
                holds even if a caller mislabels one. */}
            {renderList(hidden.map((r) => ({ ...r, highlighted: false })))}
          </Collapse>
        </Box>
      )}
    </Box>
  );
};
