import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { SearchField } from "./SearchField";

const meta = {
  title: "Inputs/SearchField",
  component: SearchField,
  // Dummy args satisfy the required props; the interactive render owns real state.
  args: { value: "", onChange: () => undefined },
} satisfies Meta<typeof SearchField>;

export default meta;
type Story = StoryObj<typeof meta>;

// Controlled wrapper so the story is interactive (type + clear).
const Interactive = ({
  placeholder,
  prominent,
}: {
  placeholder?: string;
  prominent?: boolean;
}) => {
  const [value, setValue] = useState("");
  return (
    <SearchField
      value={value}
      onChange={setValue}
      placeholder={placeholder}
      prominent={prominent}
    />
  );
};

/** Compact (default) — the per-page browse filter: boxed outline, capped width. */
export const Empty: Story = { render: () => <Interactive /> };

export const WithPlaceholder: Story = {
  render: () => <Interactive placeholder="Filter genres" />,
};

/** Prominent — the advanced-search hero query: full width, larger, bottom-border underline. */
export const Prominent: Story = {
  render: () => (
    <Interactive
      prominent
      placeholder="Search charts…"
    />
  ),
};
