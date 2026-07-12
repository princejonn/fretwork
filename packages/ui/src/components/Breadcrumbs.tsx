import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import NavigateNextIcon from "@mui/icons-material/NavigateNext";
import {
  Box,
  IconButton,
  Breadcrumbs as MuiBreadcrumbs,
  Link,
  Typography,
} from "@mui/material";
import { useTranslation } from "react-i18next";

export interface Crumb {
  label: string;
  /** Omit on the current (last) crumb — it renders as plain text. */
  path?: string;
}

export interface BreadcrumbsProps {
  items: Crumb[];
  onNavigate?: (path: string) => void;
  /** Router history back. When set, a back button renders before the trail (desktop has no browser
   *  back). Omit it and no button shows. */
  onBack?: () => void;
  /** Disables the back button (no earlier history entry). Ignored without `onBack`. Default enabled. */
  canGoBack?: boolean;
}

/** A navigation trail (Home › Section › Current), optionally led by a history back button.
 *  Presentational — the page builds the trail and wires `onNavigate`/`onBack` to the router. The
 *  last crumb (or any without a path) is plain text. */
export const Breadcrumbs = ({
  items,
  onNavigate,
  onBack,
  canGoBack = true,
}: BreadcrumbsProps) => {
  const { t } = useTranslation();
  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, mb: 2 }}>
      {onBack ? (
        <IconButton
          size="small"
          aria-label={t("a11y.back")}
          onClick={onBack}
          disabled={!canGoBack}
          sx={{ mr: 0.5 }}
        >
          <ArrowBackIcon fontSize="small" />
        </IconButton>
      ) : null}
      <MuiBreadcrumbs
        separator={<NavigateNextIcon fontSize="small" />}
        aria-label={t("a11y.breadcrumb")}
      >
        {items.map((item, index) => {
          const path = item.path;
          const isLast = index === items.length - 1;
          if (isLast || !path) {
            return (
              <Typography
                key={index}
                color="text.primary"
              >
                {item.label}
              </Typography>
            );
          }
          return (
            <Link
              key={index}
              component="button"
              color="inherit"
              underline="hover"
              onClick={() => onNavigate?.(path)}
            >
              {item.label}
            </Link>
          );
        })}
      </MuiBreadcrumbs>
    </Box>
  );
};
