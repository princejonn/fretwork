import type { StorybookConfig } from "@storybook/react-vite";

const config: StorybookConfig = {
  stories: ["../src/**/*.stories.@(ts|tsx)"],
  addons: [],
  framework: { name: "@storybook/react-vite", options: {} },
  // Serve the shared translations at /locales so the i18next http backend can fetch them in stories.
  staticDirs: [{ from: "../../i18n/locales", to: "/locales" }],
};

export default config;
