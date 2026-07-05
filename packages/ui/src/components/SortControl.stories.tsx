import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { SortControl } from "./SortControl";

const meta = {
  title: "Components/SortControl",
  component: SortControl,
  args: { options: [], value: "", dir: "desc", onChange: () => undefined },
} satisfies Meta<typeof SortControl>;

export default meta;
type Story = StoryObj<typeof meta>;

const options = [
  { value: "popularity", label: "Popularity" },
  { value: "songCount", label: "Songs" },
  { value: "name", label: "Name" },
];

const Interactive = () => {
  const [value, setValue] = useState("popularity");
  const [dir, setDir] = useState<"asc" | "desc">("desc");
  return (
    <SortControl
      options={options}
      value={value}
      dir={dir}
      onChange={(v, d) => {
        setValue(v);
        setDir(d);
      }}
    />
  );
};

export const Default: Story = { render: () => <Interactive /> };
