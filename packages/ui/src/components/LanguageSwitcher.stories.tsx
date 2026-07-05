import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { LanguageSwitcher } from "./LanguageSwitcher";

const languages = [
  { code: "en-GB", label: "English (UK)", flag: "gb" },
  { code: "de-DE", label: "Deutsch", flag: "de" },
  { code: "fr-FR", label: "Français", flag: "fr" },
  { code: "nb-NO", label: "Norsk", flag: "no" },
];

const meta = {
  title: "Components/LanguageSwitcher",
  component: LanguageSwitcher,
  args: { languages, current: "en-GB", onChange: () => undefined },
} satisfies Meta<typeof LanguageSwitcher>;

export default meta;
type Story = StoryObj<typeof meta>;

const Interactive = () => {
  const [current, setCurrent] = useState("en-GB");
  return (
    <LanguageSwitcher
      languages={languages}
      current={current}
      onChange={setCurrent}
    />
  );
};

export const Default: Story = { render: () => <Interactive /> };
