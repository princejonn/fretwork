import {
  Box,
  FormControl,
  InputLabel,
  MenuItem,
  Pagination,
  Select,
  Stack,
} from "@mui/material";
import { useTranslation } from "react-i18next";

export interface PaginationBarProps {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
  /** Optional per-page selector — pass all three to show it. */
  pageSize?: number;
  pageSizeOptions?: number[];
  onPageSizeChange?: (size: number) => void;
}

/** Centred page selector (+ optional per-page picker) for the browse/search lists. Presentational —
 *  the page owns the current page + total (from the URL + the response). Renders nothing when there's
 *  a single page and no per-page control. Bounded browsing: only the current page's tiles are ever in
 *  the DOM, so a 19k-item list stays light. */
export const PaginationBar = ({
  page,
  totalPages,
  onChange,
  pageSize,
  pageSizeOptions,
  onPageSizeChange,
}: PaginationBarProps) => {
  const { t } = useTranslation();
  const showPager = totalPages > 1;
  const showSize =
    pageSize != null && onPageSizeChange != null && (pageSizeOptions?.length ?? 0) > 0;
  if (!showPager && !showSize) return null;

  return (
    <Stack
      direction="row"
      spacing={2}
      sx={{
        justifyContent: "center",
        alignItems: "center",
        flexWrap: "wrap",
        gap: 1,
        py: 4,
      }}
    >
      {showPager && (
        <Box>
          <Pagination
            count={totalPages}
            page={page}
            onChange={(_, next) => onChange(next)}
            color="primary"
            shape="rounded"
            siblingCount={1}
            boundaryCount={1}
          />
        </Box>
      )}
      {showSize && (
        <FormControl
          size="small"
          sx={{ minWidth: 110 }}
        >
          <InputLabel id="per-page-label">{t("pagination.perPage")}</InputLabel>
          <Select
            labelId="per-page-label"
            label={t("pagination.perPage")}
            value={pageSize}
            onChange={(event) => onPageSizeChange(Number(event.target.value))}
          >
            {pageSizeOptions!.map((size) => (
              <MenuItem
                key={size}
                value={size}
              >
                {size}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      )}
    </Stack>
  );
};
