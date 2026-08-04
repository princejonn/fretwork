import { useConfig } from "@fretwork/api-client";
import {
  Breadcrumbs,
  LibraryTable,
  PaginationBar,
  type LibraryTableRow,
} from "@fretwork/ui";
import { Box, Typography } from "@mui/material";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { useHistoryBack } from "../hooks/use-history-back";
import { useInstalledLibrary } from "../library/LibraryProvider";
import { usePlatform } from "../platform/platform-context";

const PAGE_SIZE = 100;

/**
 * The local charts that didn't match any catalog song — reached from the Library page's counter (shown
 * only when there are any). These are custom/private charts, or content that differs from the catalog's
 * copy; the future manual-matcher will let the user pin them to a song. Shown as the {@link LibraryTable}
 * (not clickable — no song to open yet). Desktop-only.
 */
export const UnmatchedChartsPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { goBack, canGoBack } = useHistoryBack();
  const { libraryScanner } = usePlatform();
  const { entries } = useInstalledLibrary();
  const config = useConfig();
  const [page, setPage] = useState(1);

  const instrumentMap = useMemo(
    () => new Map((config.data?.instruments ?? []).map((i) => [i.key, i])),
    [config.data],
  );

  const rows = useMemo<LibraryTableRow[]>(
    () =>
      entries
        .filter((e) => e.songId == null)
        .sort((a, b) => a.name.localeCompare(b.name) || a.artist.localeCompare(b.artist))
        .map((e) => ({
          id: e.md5,
          title: e.name,
          artist: e.artist,
          charter: e.charter,
          instruments: e.instruments.map(({ instrument }) => ({
            key: instrument,
            iconUrl: instrumentMap.get(instrument)?.iconUrl ?? null,
            label: instrumentMap.get(instrument)?.label ?? instrument,
          })),
          lengthSec: e.lengthSec,
          matched: false,
        })),
    [entries, instrumentMap],
  );

  // Clamp back to page 1 if the set shrinks (e.g. a re-scan resolved some).
  useEffect(() => setPage(1), [rows.length]);

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const pageRows = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <Box sx={{ maxWidth: 1000, mx: "auto" }}>
      <Breadcrumbs
        items={[
          { label: t("nav.home"), path: "/" },
          { label: t("nav.library"), path: "/library" },
          { label: t("library.unmatchedTitle") },
        ]}
        onNavigate={navigate}
        onBack={goBack}
        canGoBack={canGoBack}
      />
      <Typography
        variant="h4"
        sx={{ fontWeight: 700, mt: 1 }}
      >
        {t("library.unmatchedTitle")}
      </Typography>
      <Typography
        color="text.secondary"
        sx={{ mb: 2 }}
      >
        {t("library.unmatchedHelp")}
      </Typography>
      {!libraryScanner ? (
        <Typography color="text.secondary">{t("library.desktopOnly")}</Typography>
      ) : rows.length === 0 ? (
        <Typography color="text.secondary">{t("library.allMatched")}</Typography>
      ) : (
        <>
          <LibraryTable rows={pageRows} />
          <PaginationBar
            page={page}
            totalPages={totalPages}
            onChange={setPage}
          />
        </>
      )}
    </Box>
  );
};
