import type { Meta, StoryObj } from "@storybook/react-vite";
import { DownloadButton } from "./DownloadButton";

const meta = {
  title: "Components/DownloadButton",
  component: DownloadButton,
  parameters: { layout: "centered" },
  args: { onClick: () => {} },
} satisfies Meta<typeof DownloadButton>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Chart-table row size. */
export const Small: Story = { args: { size: "small" } };
/** Song-detail header size. */
export const Header: Story = { args: { size: "medium" } };
/** The pinned/best pick → green. */
export const Pinned: Story = { args: { size: "medium", color: "success" } };
