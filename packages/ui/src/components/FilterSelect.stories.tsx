import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { FilterSelect } from "./FilterSelect";

const meta = {
  title: "Components/FilterSelect",
  component: FilterSelect,
} satisfies Meta<typeof FilterSelect>;

export default meta;
type Story = StoryObj<typeof meta>;

const options = [
  { value: "guitar", label: "Guitar" },
  { value: "bass", label: "Bass" },
  { value: "drums", label: "Drums" },
  { value: "keys", label: "Keys" },
  { value: "vocals", label: "Vocals" },
];

export const Interactive: Story = {
  args: { label: "Instruments", options, value: [], onChange: () => undefined },
  render: (args) => {
    const [value, setValue] = useState<string[]>(args.value);
    return (
      <FilterSelect
        {...args}
        value={value}
        onChange={setValue}
      />
    );
  },
};
