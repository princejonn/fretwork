import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { SortButtons, type SortValue } from "./SortButtons";

const options = [
  { value: "songCount", label: "Songs" },
  { value: "popularity", label: "Popularity" },
  { value: "year", label: "Year" },
  { value: "name", label: "Name" },
];

// The promote rule, inline for the interactive story (matches apps/web cycleSortTerms).
const cycle = (value: SortValue[], field: string): SortValue[] => {
  const existing = value.find((t) => t.field === field);
  const rest = value.filter((t) => t.field !== field);
  if (!existing) return [{ field, dir: "asc" }, ...rest];
  if (existing.dir === "asc") return [{ field, dir: "desc" }, ...rest];
  return rest;
};

const meta = {
  title: "Components/SortButtons",
  component: SortButtons,
  parameters: { layout: "padded" },
  args: { options, value: [], onCycle: () => undefined },
} satisfies Meta<typeof SortButtons>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Interactive: Story = {
  render: (args) => {
    const [value, setValue] = useState<SortValue[]>([
      { field: "songCount", dir: "desc" },
    ]);
    return (
      <SortButtons
        {...args}
        value={value}
        onCycle={(field) => setValue((prev) => cycle(prev, field))}
      />
    );
  },
};

export const MultiActive: Story = {
  args: {
    value: [
      { field: "popularity", dir: "desc" },
      { field: "songCount", dir: "desc" },
      { field: "name", dir: "asc" },
    ],
    onCycle: () => undefined,
  },
};
