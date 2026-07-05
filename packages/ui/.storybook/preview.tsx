import { SUPPORTED_LOCALES, i18n } from "@fretwork/i18n";
import type { Preview } from "@storybook/react-vite";
import { useEffect } from "react";
import { I18nextProvider } from "react-i18next";
import { AppTheme } from "../src/theme/AppTheme";

// Every story renders inside the Fretwork theme + i18n. The toolbar globe switches locale live, so
// translated components (BrowseRow's empty/error, …) can be reviewed in every language.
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
    (Story, context) => {
      const locale = context.globals.locale as string;

      useEffect(() => {
        void i18n.changeLanguage(locale);
      }, [locale]);

      return (
        <I18nextProvider i18n={i18n}>
          <AppTheme>
            <Story />
          </AppTheme>
        </I18nextProvider>
      );
    },
  ],
};

export default preview;
