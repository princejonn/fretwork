import { CssBaseline, ThemeProvider } from "@mui/material";
import type { ReactNode } from "react";
import "../fonts";
import { theme } from "./theme";

/** Root theme boundary: applies the Fretwork theme + a CSS baseline and loads the fonts. Dark by
 *  default. Wrap the app (and every Storybook story) in this. */
export const AppTheme = ({ children }: { children: ReactNode }) => (
  <ThemeProvider
    theme={theme}
    defaultMode="dark"
  >
    <CssBaseline />
    {children}
  </ThemeProvider>
);
