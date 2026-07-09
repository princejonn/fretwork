import { createTheme } from "@mui/material/styles";

/** The Fretwork logo/wordmark face — Protest Strike (loaded via @fontsource in `fonts`). */
export const logoFontFamily = '"Protest Strike", system-ui, sans-serif';

/** Decorative accent face for the featured chart author on song cards — Limelight (via @fontsource). */
export const authorFontFamily = '"Limelight", system-ui, sans-serif';

const bodyFontFamily = '"Arimo", "Helvetica Neue", Arial, sans-serif';

/**
 * The Fretwork MUI theme. Dark-first (Apple Music / Spotify feel), CSS-variable driven so both color
 * schemes ship and switch by a `.dark`/`.light` class. Arimo everywhere; the logo overrides to
 * Protest Strike locally.
 */
export const theme = createTheme({
  cssVariables: { colorSchemeSelector: "class" },
  colorSchemes: {
    dark: {
      palette: {
        primary: { main: "#8f6dff" },
        background: { default: "#0f0f12", paper: "#17171c" },
      },
    },
    light: {
      palette: {
        primary: { main: "#6c4cf1" },
        background: { default: "#faf9fc", paper: "#ffffff" },
      },
    },
  },
  shape: { borderRadius: 12 },
  typography: {
    fontFamily: bodyFontFamily,
    h1: { fontWeight: 700 },
    h2: { fontWeight: 700 },
    h6: { fontWeight: 700 },
    button: { textTransform: "none", fontWeight: 500 },
  },
});
