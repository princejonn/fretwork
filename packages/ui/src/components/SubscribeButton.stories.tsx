import type { Meta, StoryObj } from "@storybook/react-vite";
import { SubscribeButton } from "./SubscribeButton";

const meta = {
  title: "Components/SubscribeButton",
  component: SubscribeButton,
  parameters: { layout: "centered" },
  args: { onClick: () => {} },
} satisfies Meta<typeof SubscribeButton>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Chart-table row size. */
export const Small: Story = { args: { size: "small" } };
/** Song-detail header size (big + chunky). */
export const Large: Story = { args: { size: "large" } };
