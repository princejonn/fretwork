import { Box, IconButton, Typography } from "@mui/material";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import type { FC } from "react";
import { useTranslation } from "react-i18next";

export interface SectionPagerProps {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
  /** a11y labels — default to the translated chrome. */
  prevLabel?: string;
  nextLabel?: string;
}

/**
 * A compact prev/next arrow pager for a single multi-entity search section. The search page shows ≤20
 * of each entity; this steps through the rest in LOCAL (non-URL) state, so paging one section doesn't
 * disturb the others or the shareable `?q`. Renders nothing when there's a single page. Presentational —
 * the page owns the page number and reads `totalPages` off the response.
 */
export const SectionPager: FC<SectionPagerProps> = ({
  page,
  totalPages,
  onChange,
  prevLabel,
  nextLabel,
}) => {
  const { t } = useTranslation();
  if (totalPages <= 1) return null;

  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
      <IconButton
        size="small"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
        aria-label={prevLabel ?? t("pagination.prev")}
      >
        <ChevronLeftIcon fontSize="small" />
      </IconButton>
      <Typography
        variant="body2"
        color="text.secondary"
        sx={{ minWidth: 48, textAlign: "center", fontVariantNumeric: "tabular-nums" }}
      >
        {page} / {totalPages}
      </Typography>
      <IconButton
        size="small"
        disabled={page >= totalPages}
        onClick={() => onChange(page + 1)}
        aria-label={nextLabel ?? t("pagination.next")}
      >
        <ChevronRightIcon fontSize="small" />
      </IconButton>
    </Box>
  );
};
