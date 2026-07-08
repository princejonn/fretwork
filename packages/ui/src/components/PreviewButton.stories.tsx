import type { Meta, StoryObj } from "@storybook/react-vite";
import { PreviewButton } from "./PreviewButton";

const meta = {
  title: "Components/PreviewButton",
  component: PreviewButton,
  parameters: { layout: "centered" },
  args: { onClick: () => {} },
} satisfies Meta<typeof PreviewButton>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Idle → Play. */
export const Idle: Story = {};
/** Active → Pause (now-playing + progress live in the MiniPlayer). */
export const Playing: Story = { args: { active: true } };
/** Loading the clip → spinner + disabled. */
export const Loading: Story = { args: { loading: true } };
