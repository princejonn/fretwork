import type { Meta, StoryObj } from "@storybook/react-vite";
import { PlayButton } from "./PlayButton";

const meta = {
  title: "Components/PlayButton",
  component: PlayButton,
  parameters: { layout: "centered" },
  args: { onToggle: () => undefined, label: "Play preview" },
} satisfies Meta<typeof PlayButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Idle: Story = { args: { state: "idle" } };
export const Loading: Story = { args: { state: "loading" } };
export const Playing: Story = {
  args: { state: "playing", progress: 45, label: "Pause preview" },
};
