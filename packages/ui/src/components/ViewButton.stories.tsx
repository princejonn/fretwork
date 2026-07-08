import type { Meta, StoryObj } from "@storybook/react-vite";
import { ViewButton } from "./ViewButton";

const meta = {
  title: "Components/ViewButton",
  component: ViewButton,
  parameters: { layout: "centered" },
  args: { onClick: () => {} },
} satisfies Meta<typeof ViewButton>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Chart-table row size. */
export const Small: Story = { args: { size: "small" } };
/** Song-detail header size (big + chunky). */
export const Large: Story = { args: { size: "large" } };
