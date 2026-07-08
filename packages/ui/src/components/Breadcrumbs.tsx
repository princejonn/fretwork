import NavigateNextIcon from "@mui/icons-material/NavigateNext";
import { Breadcrumbs as MuiBreadcrumbs, Link, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";

export interface Crumb {
  label: string;
  /** Omit on the current (last) crumb — it renders as plain text. */
  path?: string;
}

export interface BreadcrumbsProps {
  items: Crumb[];
  onNavigate?: (path: string) => void;
}

/** A navigation trail (Home › Section › Current). Presentational — the page builds the trail and
 *  wires `onNavigate` to the router. The last crumb (or any without a path) is plain text. */
export const Breadcrumbs = ({ items, onNavigate }: BreadcrumbsProps) => {
  const { t } = useTranslation();
  return (
    <MuiBreadcrumbs
      separator={<NavigateNextIcon fontSize="small" />}
      sx={{ mb: 2 }}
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
  );
};
