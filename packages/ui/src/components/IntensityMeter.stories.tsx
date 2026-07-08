import type { Meta, StoryObj } from "@storybook/react-vite";
import { IntensityMeter } from "./IntensityMeter";

const meta = {
  title: "Components/IntensityMeter",
  component: IntensityMeter,
  args: { value: 4, label: "Intensity 4 / 6" },
} satisfies Meta<typeof IntensityMeter>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Mid: Story = {};
export const Low: Story = { args: { value: 1, label: "Intensity 1 / 6" } };
export const Max: Story = { args: { value: 6, label: "Intensity 6 / 6" } };
export const Zero: Story = { args: { value: 0, label: "Intensity 0 / 6" } };
/** Unknown intensity (enchor gave no `diff_*`) → "?". */
export const Unknown: Story = { args: { value: null, label: "Intensity unknown" } };
