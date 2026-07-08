import { Alert, Box, Skeleton, Typography } from "@mui/material";
import { Children, type FC, type PropsWithChildren, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

/** The tiles (e.g. MediaCards) ride `children` (via PropsWithChildren). */
export interface BrowseRowProps extends PropsWithChildren {
  /** Optional row heading. Omit on a page that supplies its own title (e.g. BrowsePage). */
  title?: string;
  /** Optional element beside the title (e.g. a "See all →" link). */
  action?: ReactNode;
  loading?: boolean;
  error?: boolean;
  /** Skeleton tiles shown while loading. */
  skeletonCount?: number;
  /** Overrides the translated default (`browse.empty`). */
  emptyText?: string;
  /** Overrides the translated default (`browse.error`). */
  errorText?: string;
  /** Min column width for the auto-fill grid (px). Default 150 (square tiles); pass a larger value
   *  for wide tiles like the horizontal `CollageCard`. Ignored when `columns` is set. */
  minColWidth?: number;
  /** Fixed column count per breakpoint (e.g. `{ xs: 1, md: 2 }` for wide song cards). Overrides the
   *  auto-fill `minColWidth` layout when set. */
  columns?: Partial<Record<"xs" | "sm" | "md" | "lg" | "xl", number>>;
}

const Grid: FC<
  PropsWithChildren<{ minColWidth?: number; columns?: BrowseRowProps["columns"] }>
> = ({ children, minColWidth = 150, columns }) => (
  <Box
    sx={{
      display: "grid",
      gap: 2,
      gridTemplateColumns: columns
        ? Object.fromEntries(
            Object.entries(columns).map(([bp, n]) => [bp, `repeat(${n}, 1fr)`]),
          )
        : `repeat(auto-fill, minmax(${minColWidth}px, 1fr))`,
    }}
  >
    {children}
  </Box>
);

/**
 * A titled row/grid of browse tiles with built-in loading / error / empty presentation. A page or
 * container feeds it the query status + the cards; it owns how each state looks. Presentational — no
 * data access, so all four states are Storybook stories.
 */
export const BrowseRow: FC<BrowseRowProps> = ({
  title,
  action,
  loading = false,
  error = false,
  skeletonCount = 8,
  emptyText,
  errorText,
  minColWidth,
  columns,
  children,
}) => {
  const { t } = useTranslation();
  const isEmpty = !loading && !error && Children.count(children) === 0;

  return (
    <Box sx={{ mb: 5 }}>
      {title || action ? (
        <Box
          sx={{
            display: "flex",
            alignItems: "baseline",
            justifyContent: "space-between",
            gap: 2,
            mb: 2,
          }}
        >
          <Typography
            variant="h5"
            sx={{ fontWeight: 700 }}
          >
            {title}
          </Typography>
          {action}
        </Box>
      ) : null}

      {loading ? (
        <Grid
          minColWidth={minColWidth}
          columns={columns}
        >
          {Array.from({ length: skeletonCount }, (_, i) => (
            <Box key={i}>
              <Skeleton
                variant="rounded"
                sx={{ aspectRatio: "1 / 1", mb: 1 }}
              />
              <Skeleton width="80%" />
              <Skeleton width="50%" />
            </Box>
          ))}
        </Grid>
      ) : error ? (
        <Alert severity="error">{errorText ?? t("browse.error")}</Alert>
      ) : isEmpty ? (
        <Typography color="text.secondary">{emptyText ?? t("browse.empty")}</Typography>
      ) : (
        <Grid
          minColWidth={minColWidth}
          columns={columns}
        >
          {children}
        </Grid>
      )}
    </Box>
  );
};
