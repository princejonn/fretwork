import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { LetterBar } from "./LetterBar";

const meta = {
  title: "Components/LetterBar",
  component: LetterBar,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof LetterBar>;

export default meta;
type Story = StoryObj<typeof meta>;

// Resize the preview: a wide+tall viewport shows the fixed right rail; a small one falls back to the
// inline dropdown.
export const Responsive: Story = {
  args: { value: null, onChange: () => undefined },
  render: (args) => {
    const [value, setValue] = useState<string | null>(args.value);
    return (
      <div style={{ minHeight: "100vh", padding: 24 }}>
        <LetterBar
          {...args}
          value={value}
          onChange={setValue}
        />
      </div>
    );
  },
};
