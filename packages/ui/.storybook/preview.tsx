import { SUPPORTED_LOCALES, i18n } from "@fretwork/i18n";
import { CssBaseline, ThemeProvider } from "@mui/material";
import { withThemeByClassName } from "@storybook/addon-themes";
import type { Preview } from "@storybook/react-vite";
import { useEffect } from "react";
import { I18nextProvider } from "react-i18next";
import "../src/fonts";
import { theme } from "../src/theme/theme";

// Every story renders inside the Fretwork theme + i18n. The globe toolbar switches locale live; the
// paint-roller toolbar (addon-themes) toggles light/dark by putting the MUI `.light`/`.dark` class on
// <html> (our theme uses `colorSchemeSelector: "class"`), so we use a bare ThemeProvider here (no
// forced mode) and let the class drive the scheme.
const preview: Preview = {
  parameters: {
    layout: "padded",
    controls: { matchers: { color: /(background|color)$/i, date: /Date$/i } },
  },
  initialGlobals: { locale: "en-GB" },
  globalTypes: {
    locale: {
      description: "Locale",
      toolbar: {
        icon: "globe",
        items: SUPPORTED_LOCALES.map((l) => ({ value: l.code, title: l.label })),
        dynamicTitle: true,
      },
    },
  },
  decorators: [
    withThemeByClassName({
      themes: { light: "light", dark: "dark" },
      defaultTheme: "dark",
      parentSelector: "html",
    }),
    (Story, context) => {
      const locale = context.globals.locale as string;

      useEffect(() => {
        void i18n.changeLanguage(locale);
      }, [locale]);

      return (
        <I18nextProvider i18n={i18n}>
          <ThemeProvider theme={theme}>
            <CssBaseline />
            <Story />
          </ThemeProvider>
        </I18nextProvider>
      );
    },
  ],
};

export default preview;
