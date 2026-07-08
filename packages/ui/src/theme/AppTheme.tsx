import { CssBaseline, ThemeProvider } from "@mui/material";
import type { FC, PropsWithChildren } from "react";
import "../fonts";
import { theme } from "./theme";

/** Root theme boundary: applies the Fretwork theme + a CSS baseline and loads the fonts. Dark by
 *  default. Wrap the app (and every Storybook story) in this. */
export const AppTheme: FC<PropsWithChildren> = ({ children }) => (
  <ThemeProvider
    theme={theme}
    defaultMode="dark"
  >
    <CssBaseline />
    {children}
  </ThemeProvider>
);
