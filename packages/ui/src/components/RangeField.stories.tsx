import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { RangeField } from "./RangeField";

const meta = {
  title: "Components/RangeField",
  component: RangeField,
  parameters: { layout: "centered" },
  args: { label: "Year", min: null, max: null, onChange: () => undefined },
} satisfies Meta<typeof RangeField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};
export const Seeded: Story = {
  args: { label: "Length (s)", min: 120, max: 300, step: 10 },
};

export const Interactive: Story = {
  render: (args) => {
    const [range, setRange] = useState<{ min: number | null; max: number | null }>({
      min: null,
      max: null,
    });
    return (
      <RangeField
        {...args}
        min={range.min}
        max={range.max}
        onChange={(min, max) => setRange({ min, max })}
      />
    );
  },
};
