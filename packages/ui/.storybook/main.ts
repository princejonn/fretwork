import type { StorybookConfig } from "@storybook/react-vite";

const config: StorybookConfig = {
  stories: ["../src/**/*.stories.@(ts|tsx)"],
  addons: [
    "@storybook/addon-a11y", // accessibility (axe) panel per story
    "@storybook/addon-links", // link between stories
    "@storybook/addon-themes", // light/dark theme toggle in the toolbar
    "@chromatic-com/storybook", // visual regression (Chromatic)
    "storybook-addon-pseudo-states", // preview :hover/:focus/:disabled
  ],
  framework: { name: "@storybook/react-vite", options: {} },
  // Serve the shared translations at /locales so the i18next http backend can fetch them in stories.
  staticDirs: [{ from: "../../i18n/locales", to: "/locales" }],
};

export default config;
