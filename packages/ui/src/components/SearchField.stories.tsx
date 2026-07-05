import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { SearchField } from "./SearchField";

const meta = {
  title: "Components/SearchField",
  component: SearchField,
  // Dummy args satisfy the required props; the interactive render owns real state.
  args: { value: "", onChange: () => undefined },
} satisfies Meta<typeof SearchField>;

export default meta;
type Story = StoryObj<typeof meta>;

// Controlled wrapper so the story is interactive (type + clear).
const Interactive = ({ placeholder }: { placeholder?: string }) => {
  const [value, setValue] = useState("");
  return (
    <SearchField
      value={value}
      onChange={setValue}
      placeholder={placeholder}
    />
  );
};

export const Empty: Story = { render: () => <Interactive /> };

export const WithPlaceholder: Story = {
  render: () => <Interactive placeholder="Filter genres" />,
};
