import "flag-icons/css/flag-icons.min.css";
import LanguageIcon from "@mui/icons-material/Language";
import { Box, Button, ListItemIcon, ListItemText, Menu, MenuItem } from "@mui/material";
import { useState, type MouseEvent } from "react";

export interface LanguageOption {
  code: string;
  label: string;
  /** ISO-3166 alpha-2 flag code (flag-icons). */
  flag: string;
}

export interface LanguageSwitcherProps {
  languages: readonly LanguageOption[];
  current: string;
  onChange: (code: string) => void;
}

const Flag = ({ code }: { code: string }) => (
  <Box
    component="span"
    className={`fi fi-${code}`}
    sx={{ borderRadius: "2px", flexShrink: 0 }}
  />
);

/** A flag + native-label language picker. Presentational — the app feeds it the locale list, the
 *  current code, and wires `onChange` to i18n's `changeLanguage`. */
export const LanguageSwitcher = ({
  languages,
  current,
  onChange,
}: LanguageSwitcherProps) => {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const active = languages.find((l) => l.code === current) ?? languages[0];

  const open = (event: MouseEvent<HTMLElement>) => setAnchor(event.currentTarget);
  const close = () => setAnchor(null);

  if (!active) return null;

  return (
    <>
      <Button
        fullWidth
        color="inherit"
        onClick={open}
        startIcon={<LanguageIcon />}
        sx={{ justifyContent: "flex-start", gap: 1 }}
      >
        <Flag code={active.flag} />
        {active.label}
      </Button>
      <Menu
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={close}
      >
        {languages.map((language) => (
          <MenuItem
            key={language.code}
            selected={language.code === current}
            onClick={() => {
              onChange(language.code);
              close();
            }}
          >
            <ListItemIcon>
              <Flag code={language.flag} />
            </ListItemIcon>
            <ListItemText>{language.label}</ListItemText>
          </MenuItem>
        ))}
      </Menu>
    </>
  );
};
