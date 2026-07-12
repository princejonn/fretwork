import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import {
  Box,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from "@mui/material";
import { useTranslation } from "react-i18next";
import { InstrumentIcon } from "./InstrumentIcon";

export interface LibraryTableInstrument {
  key: string;
  iconUrl?: string | null;
  label: string;
}

export interface LibraryTableRow {
  /** Stable unique key + click payload (the local chart's md5). */
  id: string;
  title: string;
  artist: string;
  charter: string;
  instruments: LibraryTableInstrument[];
  lengthSec: number | null;
  /** Matched to a catalog song → the row links to its detail page. Unmatched rows are shown greyed
   *  (in the library, not in the catalog) and aren't clickable. */
  /** Matched to a catalog song → the row is clickable (chevron). Unmatched rows are plain. */
  matched: boolean;
}

export interface LibraryTableProps {
  rows: LibraryTableRow[];
  /** Open a matched row's catalog song detail (fired with the row id). */
  onOpen?: (id: string) => void;
}

const formatLength = (sec: number | null): string => {
  if (sec == null) return "—";
  const m = Math.floor(sec / 60);
  const s = Math.abs(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
};

/** The desktop Library: a table of the user's locally-installed charts (title · artist · charter ·
 *  instruments · length). A row that matched a catalog song is clickable → its detail page; an
 *  unmatched row is greyed with a "not in catalog" note. Presentational — the page resolves matches +
 *  instrument icons and owns pagination. Desktop-only surface. */
export const LibraryTable = ({ rows, onOpen }: LibraryTableProps) => {
  const { t } = useTranslation();
  return (
    <TableContainer>
      <Table
        size="small"
        sx={{ minWidth: 640 }}
      >
        <TableHead>
          <TableRow>
            <TableCell>{t("library.colTitle")}</TableCell>
            <TableCell>{t("library.colArtist")}</TableCell>
            <TableCell>{t("library.colCharter")}</TableCell>
            <TableCell>{t("library.colInstruments")}</TableCell>
            <TableCell align="right">{t("library.colLength")}</TableCell>
            <TableCell />
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((row) => {
            const clickable = row.matched && Boolean(onOpen);
            return (
              <TableRow
                key={row.id}
                hover={clickable}
                onClick={clickable ? () => onOpen!(row.id) : undefined}
                sx={{ cursor: clickable ? "pointer" : "default" }}
              >
                <TableCell sx={{ fontWeight: 600 }}>
                  {row.title || t("library.untitled")}
                </TableCell>
                <TableCell>{row.artist}</TableCell>
                <TableCell sx={{ color: "text.secondary" }}>{row.charter}</TableCell>
                <TableCell>
                  <Stack
                    direction="row"
                    spacing={0.5}
                    sx={{ flexWrap: "wrap" }}
                  >
                    {row.instruments.map((inst) => (
                      <InstrumentIcon
                        key={inst.key}
                        iconUrl={inst.iconUrl}
                        label={inst.label}
                        size={16}
                      />
                    ))}
                  </Stack>
                </TableCell>
                <TableCell
                  align="right"
                  sx={{ whiteSpace: "nowrap", color: "text.secondary" }}
                >
                  {formatLength(row.lengthSec)}
                </TableCell>
                <TableCell
                  align="right"
                  sx={{ width: "1%", whiteSpace: "nowrap" }}
                >
                  {clickable ? (
                    <ChevronRightIcon
                      fontSize="small"
                      sx={{ color: "text.secondary", verticalAlign: "middle" }}
                    />
                  ) : null}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      {rows.length === 0 ? (
        <Box sx={{ py: 4, textAlign: "center", color: "text.secondary" }}>
          {t("library.empty")}
        </Box>
      ) : null}
    </TableContainer>
  );
};
