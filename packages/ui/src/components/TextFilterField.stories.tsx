import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { TextFilterField } from "./TextFilterField";

const meta = {
  title: "Components/TextFilterField",
  component: TextFilterField,
  parameters: { layout: "centered" },
  args: {
    label: "Album",
    placeholder: "contains…",
    value: "",
    onCommit: () => undefined,
  },
} satisfies Meta<typeof TextFilterField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};
export const WithValue: Story = { args: { value: "Master of Puppets" } };

export const Interactive: Story = {
  render: (args) => {
    const [value, setValue] = useState("");
    return (
      <TextFilterField
        {...args}
        value={value}
        onCommit={setValue}
      />
    );
  },
};
