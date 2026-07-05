import MenuIcon from "@mui/icons-material/Menu";
import {
  AppBar,
  Box,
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
import { useState, type ReactNode } from "react";
import { logoFontFamily } from "../theme/theme";

export interface NavItem {
  label: string;
  path: string;
  icon: ReactNode;
}

export interface AppShellProps {
  navItems: NavItem[];
  activePath?: string;
  onNavigate?: (path: string) => void;
  children: ReactNode;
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
export const AppShell = ({
  navItems,
  activePath,
  onNavigate,
  children,
}: AppShellProps) => {
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up("md"));
  const [mobileOpen, setMobileOpen] = useState(false);

  const nav = (
    <Box>
      <Wordmark />
      <List>
        {navItems.map((item) => (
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
        ))}
      </List>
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
                aria-label="open navigation"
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
