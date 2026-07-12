import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import MenuIcon from "@mui/icons-material/Menu";
import SearchIcon from "@mui/icons-material/Search";
import {
  AppBar,
  Box,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Toolbar,
  Typography,
  useMediaQuery,
} from "@mui/material";
import { useTheme } from "@mui/material/styles";
import { useState, type FC, type PropsWithChildren, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { logoFontFamily } from "../theme/theme";

export interface NavItem {
  label: string;
  path: string;
  icon: ReactNode;
}

/** A nav list entry — a link or a group divider. */
export type NavEntry = NavItem | { divider: true };

export interface AppShellProps extends PropsWithChildren {
  navItems: NavEntry[];
  activePath?: string;
  onNavigate?: (path: string) => void;
  /** The global search input — a sticky top bar on desktop, an expanding field (behind a search
   *  icon) in the mobile top bar. Injected by the app so `ui` stays router-agnostic. */
  search?: ReactNode;
  /** A trailing action in the top bar, beside search (e.g. the downloads entry button). Shown only when
   *  the app provides one. */
  headerAction?: ReactNode;
  /** Pinned to the bottom of the sidebar (e.g. a language switcher). */
  sidebarFooter?: ReactNode;
}

const DRAWER_WIDTH = 240;

const Wordmark = () => (
  <Typography
    variant="h5"
    sx={{
      fontFamily: logoFontFamily,
      color: "primary.main",
      // ~30% larger than the h5 default (1.5rem) for a stronger brand mark.
      fontSize: "1.95rem",
      px: 3,
      py: 2.5,
    }}
  >
    Fretwork
  </Typography>
);

/**
 * The app frame: a persistent left sidebar on desktop, a temporary drawer behind a top-bar menu on
 * mobile. Nav items + active state are injected (the app wires them to the router) so `ui` stays
 * router-agnostic.
 */
export const AppShell: FC<AppShellProps> = ({
  navItems,
  activePath,
  onNavigate,
  search,
  headerAction,
  sidebarFooter,
  children,
}) => {
  const { t } = useTranslation();
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up("md"));
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const navButton = (item: NavItem) => (
    <ListItemButton
      key={item.path}
      selected={item.path === activePath}
      onClick={() => {
        onNavigate?.(item.path);
        setMobileOpen(false);
      }}
    >
      <ListItemIcon sx={{ minWidth: 40 }}>{item.icon}</ListItemIcon>
      <ListItemText primary={item.label} />
    </ListItemButton>
  );

  const nav = (
    <Box sx={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <Wordmark />
      <List sx={{ flexGrow: 1 }}>
        {navItems.map((entry, i) =>
          "divider" in entry ? (
            <Divider
              key={`divider-${i}`}
              sx={{ my: 1 }}
            />
          ) : (
            navButton(entry)
          ),
        )}
      </List>
      {sidebarFooter ? <Box sx={{ p: 1 }}>{sidebarFooter}</Box> : null}
    </Box>
  );

  return (
    <Box sx={{ display: "flex", minHeight: "100dvh" }}>
      {isDesktop ? (
        <Drawer
          variant="permanent"
          sx={{
            width: DRAWER_WIDTH,
            flexShrink: 0,
            "& .MuiDrawer-paper": { width: DRAWER_WIDTH, boxSizing: "border-box" },
          }}
        >
          {nav}
        </Drawer>
      ) : (
        <>
          <AppBar
            position="fixed"
            color="default"
            elevation={0}
          >
            <Toolbar>
              {searchOpen && search ? (
                <>
                  <IconButton
                    edge="start"
                    aria-label={t("a11y.closeSearch")}
                    onClick={() => setSearchOpen(false)}
                  >
                    <ArrowBackIcon />
                  </IconButton>
                  <Box sx={{ flexGrow: 1, ml: 1 }}>{search}</Box>
                </>
              ) : (
                <>
                  <IconButton
                    edge="start"
                    aria-label={t("a11y.openNav")}
                    onClick={() => setMobileOpen(true)}
                  >
                    <MenuIcon />
                  </IconButton>
                  <Typography
                    sx={{
                      fontFamily: logoFontFamily,
                      color: "primary.main",
                      // ~30% larger than the h6 default (1.25rem), matching the sidebar wordmark bump.
                      fontSize: "1.625rem",
                    }}
                    variant="h6"
                  >
                    Fretwork
                  </Typography>
                  <Box sx={{ flexGrow: 1 }} />
                  {headerAction}
                  {search ? (
                    <IconButton
                      edge="end"
                      aria-label={t("a11y.openSearch")}
                      onClick={() => setSearchOpen(true)}
                    >
                      <SearchIcon />
                    </IconButton>
                  ) : null}
                </>
              )}
            </Toolbar>
          </AppBar>
          <Drawer
            variant="temporary"
            open={mobileOpen}
            onClose={() => setMobileOpen(false)}
            ModalProps={{ keepMounted: true }}
            sx={{
              "& .MuiDrawer-paper": { width: DRAWER_WIDTH, boxSizing: "border-box" },
            }}
          >
            {nav}
          </Drawer>
        </>
      )}

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          width: "100%",
          minWidth: 0,
          display: "flex",
          flexDirection: "column",
        }}
      >
        {isDesktop && (search || headerAction) ? (
          <Box
            sx={{
              position: "sticky",
              top: 0,
              zIndex: (z) => z.zIndex.appBar,
              bgcolor: "background.default",
              borderBottom: 1,
              borderColor: "divider",
              px: 3,
              py: 1.5,
              display: "flex",
              alignItems: "center",
              gap: 1,
            }}
          >
            <Box sx={{ flexGrow: 1, minWidth: 0 }}>{search}</Box>
            {headerAction}
          </Box>
        ) : null}
        {!isDesktop && <Toolbar />}
        <Box sx={{ p: { xs: 2, md: 3 }, flexGrow: 1, minWidth: 0 }}>{children}</Box>
      </Box>
    </Box>
  );
};
