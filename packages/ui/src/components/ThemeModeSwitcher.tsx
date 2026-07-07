import BrightnessAutoOutlinedIcon from "@mui/icons-material/BrightnessAutoOutlined";
import DarkModeOutlinedIcon from "@mui/icons-material/DarkModeOutlined";
import LightModeOutlinedIcon from "@mui/icons-material/LightModeOutlined";
import { Button, ListItemIcon, ListItemText, Menu, MenuItem } from "@mui/material";
import { useState, type MouseEvent } from "react";
import { useTranslation } from "react-i18next";

export type ThemeMode = "system" | "light" | "dark";

const MODES: { mode: ThemeMode; Icon: typeof LightModeOutlinedIcon; fallback: string }[] =
  [
    { mode: "system", Icon: BrightnessAutoOutlinedIcon, fallback: "System" },
    { mode: "light", Icon: LightModeOutlinedIcon, fallback: "Light" },
    { mode: "dark", Icon: DarkModeOutlinedIcon, fallback: "Dark" },
  ];

export interface ThemeModeSwitcherProps {
  mode: ThemeMode;
  onChange: (mode: ThemeMode) => void;
}

/** System / light / dark picker. Presentational — the app wires `mode`/`onChange` to MUI's
 *  `useColorScheme`. Labels are i18n (`theme.<mode>`); mirrors the LanguageSwitcher UX so both sit
 *  together in the sidebar footer. */
export const ThemeModeSwitcher = ({ mode, onChange }: ThemeModeSwitcherProps) => {
  const { t } = useTranslation();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const active = MODES.find((m) => m.mode === mode) ?? MODES[0];
  const label = (m: (typeof MODES)[number]) =>
    t(`theme.${m.mode}`, { defaultValue: m.fallback });

  return (
    <>
      <Button
        fullWidth
        color="inherit"
        onClick={(e: MouseEvent<HTMLElement>) => setAnchor(e.currentTarget)}
        sx={{ justifyContent: "flex-start", gap: 1 }}
      >
        <active.Icon fontSize="small" />
        {label(active)}
      </Button>
      <Menu
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={() => setAnchor(null)}
      >
        {MODES.map((m) => (
          <MenuItem
            key={m.mode}
            selected={m.mode === mode}
            onClick={() => {
              onChange(m.mode);
              setAnchor(null);
            }}
          >
            <ListItemIcon>
              <m.Icon fontSize="small" />
            </ListItemIcon>
            <ListItemText>{label(m)}</ListItemText>
          </MenuItem>
        ))}
      </Menu>
    </>
  );
};
