import type { Meta, StoryObj } from "@storybook/react-vite";
import { ThemeModeSwitcher } from "./ThemeModeSwitcher";

const meta = {
  title: "Components/ThemeModeSwitcher",
  component: ThemeModeSwitcher,
  parameters: { layout: "centered" },
  args: { onChange: () => {} },
} satisfies Meta<typeof ThemeModeSwitcher>;

export default meta;
type Story = StoryObj<typeof meta>;

export const System: Story = { args: { mode: "system" } };
export const Light: Story = { args: { mode: "light" } };
export const Dark: Story = { args: { mode: "dark" } };
