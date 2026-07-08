import type { Meta, StoryObj } from "@storybook/react-vite";
import { RemindButton } from "./RemindButton";

const meta = {
  title: "Actions/RemindButton",
  component: RemindButton,
  parameters: { layout: "centered" },
  args: { onClick: () => {} },
} satisfies Meta<typeof RemindButton>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Chart-table row size. */
export const Small: Story = { args: { size: "small" } };
/** Song-detail header size (big + chunky). */
export const Large: Story = { args: { size: "large" } };
