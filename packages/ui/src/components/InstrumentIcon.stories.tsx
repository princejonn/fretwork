import type { Meta, StoryObj } from "@storybook/react-vite";
import { InstrumentIcon } from "./InstrumentIcon";

const meta = {
  title: "Components/InstrumentIcon",
  component: InstrumentIcon,
  parameters: { layout: "centered" },
  args: { label: "Guitar" },
} satisfies Meta<typeof InstrumentIcon>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithIcon: Story = {
  args: { iconUrl: "https://static.enchor.us/instrument-guitar.png", size: 24 },
};

export const Required: Story = {
  args: {
    iconUrl: "https://static.enchor.us/instrument-guitar.png",
    size: 24,
    highlight: "match",
  },
};

export const Wanted: Story = {
  args: {
    iconUrl: "https://static.enchor.us/instrument-guitar.png",
    size: 24,
    highlight: "preferred",
  },
};

export const NoIcon: Story = {
  args: { iconUrl: null },
};
