import { ThemeModeSwitcher } from "@fretwork/ui";
import { useColorScheme } from "@mui/material/styles";

/** Binds the dumb ThemeModeSwitcher to MUI's color-scheme state (persisted to localStorage by MUI).
 *  `mode` is undefined until mount (SSR guard) — fall back to "system" so the control still renders. */
export const ThemeModeSwitcherContainer = () => {
  const { mode, setMode } = useColorScheme();
  return (
    <ThemeModeSwitcher
      mode={mode ?? "system"}
      onChange={(next) => setMode(next)}
    />
  );
};
