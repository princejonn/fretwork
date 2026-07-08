import MenuIcon from "@mui/icons-material/Menu";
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
  /** Pinned to the bottom of the sidebar (e.g. a language switcher). */
  sidebarFooter?: ReactNode;
}

const DRAWER_WIDTH = 240;

const Wordmark = () => (
  <Typography
    variant="h5"
    sx={{ fontFamily: logoFontFamily, color: "primary.main", px: 3, py: 2.5 }}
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
  sidebarFooter,
  children,
}) => {
  const { t } = useTranslation();
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up("md"));
  const [mobileOpen, setMobileOpen] = useState(false);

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
              <IconButton
                edge="start"
                aria-label={t("a11y.openNav")}
                onClick={() => setMobileOpen(true)}
              >
                <MenuIcon />
              </IconButton>
              <Typography
                sx={{ fontFamily: logoFontFamily, color: "primary.main" }}
                variant="h6"
              >
                Fretwork
              </Typography>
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
        sx={{ flexGrow: 1, p: { xs: 2, md: 3 }, width: "100%" }}
      >
        {!isDesktop && <Toolbar />}
        {children}
      </Box>
    </Box>
  );
};
