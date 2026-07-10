import { Box, ButtonBase, Collapse, Typography } from "@mui/material";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import TuneIcon from "@mui/icons-material/Tune";
import { useState, type FC, type PropsWithChildren } from "react";
import { useTranslation } from "react-i18next";

export interface AdvancedFiltersProps extends PropsWithChildren {
  /** Header label — defaults to the translated "Advanced" chrome. */
  label?: string;
  /** Initial expanded state (uncontrolled). Defaults to collapsed — the panel opens only on demand,
   *  or when the caller deep-links with facets already set. */
  defaultOpen?: boolean;
}

/**
 * The collapsible "Advanced" card that holds the Search page's extra filter knobs. Collapsed by
 * default (a bare query drives the multi-entity results); the header bar toggles the knobs into view.
 * Presentational — owns only its own open/closed UI state; the page owns the filter values. A caller
 * that already has facets (e.g. a shared `?instruments=…` link) passes `defaultOpen` so they're visible.
 */
export const AdvancedFilters: FC<AdvancedFiltersProps> = ({
  label,
  defaultOpen = false,
  children,
}) => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(defaultOpen);
  const heading = label ?? t("search.advanced");

  return (
    <Box sx={{ bgcolor: "background.paper", borderRadius: 2, overflow: "hidden" }}>
      <ButtonBase
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        sx={{
          width: "100%",
          justifyContent: "space-between",
          gap: 1,
          px: { xs: 1.5, sm: 2 },
          py: 1.5,
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <TuneIcon
            fontSize="small"
            color="action"
          />
          <Typography sx={{ fontWeight: 600 }}>{heading}</Typography>
        </Box>
        <ExpandMoreIcon
          color="action"
          sx={{
            transform: open ? "rotate(180deg)" : "none",
            transition: (theme) => theme.transitions.create("transform"),
          }}
        />
      </ButtonBase>
      <Collapse in={open}>
        <Box sx={{ px: { xs: 1.5, sm: 2 }, pb: { xs: 1.5, sm: 2 } }}>{children}</Box>
      </Collapse>
    </Box>
  );
};
